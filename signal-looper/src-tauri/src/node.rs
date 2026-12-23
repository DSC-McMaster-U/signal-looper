use crate::assets::AudioBuffer; 
use std::sync::{Arc, atomic::{AtomicU32, Ordering}};

pub struct Preview {
    buffer: Arc<crate::audio_buffer::AudioBuffer>,
    position: f64,
    end: usize,
    volume: Arc<AtomicU32>,
    gain: f32,
}

impl Preview {
    pub fn new(buffer: Arc<crate::audio_buffer::AudioBuffer>, start: f64, end: f64,
               volume: Arc<AtomicU32>, gain: f32) -> Result<Self, String> {
        if !(0.0 <= start && start < end && end <= buffer.duration_seconds())
            || !(0.0..=1.0).contains(&gain) {
            return Err("Invalid preview range or volume".into());
        }
        let rate = f64::from(buffer.sample_rate());
        let position = (start * rate).floor();
        let end = ((end * rate).round() as usize).clamp(position as usize + 1, buffer.frame_count());
        Ok(Self { buffer, position, end, volume, gain })
    }

    pub fn render(&mut self, out: &mut [f32], output_rate: u32) -> bool {
        let i = self.position as usize;
        if i >= self.end { return false; }
        let a = self.buffer.frame(i).unwrap();
        let b = self.buffer.frame((i + 1).min(self.end - 1)).unwrap();
        let fraction = self.position.fract() as f32;
        let gain = self.gain * f32::from_bits(self.volume.load(Ordering::Relaxed));
        for (channel, sample) in out.iter_mut().enumerate() {
            let c = channel.min(a.len() - 1);
            *sample += (a[c] + (b[c] - a[c]) * fraction) * gain;
        }
        self.position += f64::from(self.buffer.sample_rate()) / f64::from(output_rate);
        self.position < self.end as f64
    }
}

#[test]
fn preview_only_plays_selected_frames() {
    let buffer = Arc::new(crate::audio_buffer::AudioBuffer::from_source(
        vec![0.9, 0.25, -0.5, 0.9], 1, 48000).unwrap());
    let volume = Arc::new(AtomicU32::new(1f32.to_bits()));
    let mut p = Preview::new(buffer, 1.0 / 48000.0, 3.0 / 48000.0, volume, 1.0).unwrap();
    let mut frames = [[0.0; 2]; 3];
    assert!(p.render(&mut frames[0], 48000));
    assert!(!p.render(&mut frames[1], 48000));
    assert!(!p.render(&mut frames[2], 48000));
    assert_eq!(frames, [[0.25; 2], [-0.5; 2], [0.0; 2]]);
}

pub struct SampleNode {
  samples: Vec<f32>,
  channels: usize,
  frame: usize, // how many frames have played so far
}

impl SampleNode {
  pub fn new(buffer: AudioBuffer) -> Self {
    Self { samples: buffer.samples, channels: buffer.channels, frame: 0 }
  }

  // add next frame into `out`, return false when clip is finished
  pub fn mix_into(&mut self, out: &mut [f32]) -> bool {
    let start = self.frame * self.channels; 
    if start + self.channels > self.samples.len() {
      return false; 
    }
    for (ch, sample) in out.iter_mut().enumerate() {
      // mono file gets copied to each output channel
      *sample += self.samples[start + ch.min(self.channels - 1)]; 
    }
    self.frame += 1;
    true
  }
}
