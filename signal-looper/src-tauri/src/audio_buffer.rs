//! Immutable, normalized audio shared by the upload library and playback code.
//! Imported audios have their own buffer and can be controlled seperately
use crate::resampler::{SAMPLE_RATE, to_48khz};

/// Interleaved f32 audio at 48 kHz. A frame contains one sample per channel:
/// stereo is [left_0, right_0, left_1, right_1, ...].
/// Share via Arc<AudioBuffer>; keep playback position in the playback controller.
#[derive(Debug)]
pub struct AudioBuffer {
    samples: Vec<f32>,
    channels: u16,
}

impl AudioBuffer {
    /// Normalize before creating a buffer, so consumers can rely on 48 kHz.
    pub(crate) fn from_source(
        samples: Vec<f32>,
        channels: u16,
        sample_rate: u32,
    ) -> Result<Self, String> {
        Ok(Self {
            samples: to_48khz(samples, channels, sample_rate)?,
            channels,
        })
    }

    pub fn samples(&self) -> &[f32] {
        &self.samples
    }

    pub fn channels(&self) -> u16 {
        self.channels
    }

    pub fn sample_rate(&self) -> u32 {
        SAMPLE_RATE
    }

    pub fn frame_count(&self) -> usize {
        self.samples.len() / usize::from(self.channels)
    }

    pub fn duration_seconds(&self) -> f64 {
        self.frame_count() as f64 / f64::from(SAMPLE_RATE)
    }

    /// Loudness overview for drawing a waveform: splits the audio into `buckets`
    /// equal slices and returns the loudest absolute sample (0.0..=1.0, any channel)
    /// in each. Only this small summary goes to the frontend, never the raw samples.
    pub fn peaks(&self, buckets: usize) -> Vec<f32> {
        let frames = self.frame_count();
        if buckets == 0 || frames == 0 {
            return Vec::new();
        }
        let channels = usize::from(self.channels);
        (0..buckets)
            .map(|b| {
                let start = b * frames / buckets;
                let end = ((b + 1) * frames / buckets).max(start + 1).min(frames);
                self.samples[start * channels..end * channels]
                    .iter()
                    .fold(0.0_f32, |peak, s| peak.max(s.abs()))
                    .min(1.0)
            })
            .collect()
    }

    /// Channel samples for a frame, or None when seeking past the end.
    pub fn frame(&self, index: usize) -> Option<&[f32]> {
        let channels = usize::from(self.channels);
        let start = index.checked_mul(channels)?;
        self.samples.get(start..start.checked_add(channels)?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn buffer(samples: Vec<f32>, channels: u16) -> AudioBuffer {
        AudioBuffer { samples, channels }
    }

    #[test]
    fn peaks_take_loudest_sample_per_bucket() {
        let b = buffer(vec![0.1, -0.5, 0.2, 0.9, -0.3, 0.0], 1);
        assert_eq!(b.peaks(2), vec![0.5, 0.9]);
    }

    #[test]
    fn peaks_look_at_every_channel() {
        // stereo frames: (0.1, -0.8), (0.4, 0.2)
        let b = buffer(vec![0.1, -0.8, 0.4, 0.2], 2);
        assert_eq!(b.peaks(1), vec![0.8]);
    }

    #[test]
    fn peaks_handle_more_buckets_than_frames_and_empty_input() {
        let b = buffer(vec![0.5, -0.25], 1);
        assert_eq!(b.peaks(4).len(), 4);
        assert!(b.peaks(0).is_empty());
        assert!(buffer(Vec::new(), 1).peaks(10).is_empty());
    }
}
