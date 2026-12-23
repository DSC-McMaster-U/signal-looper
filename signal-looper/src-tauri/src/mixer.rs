use std::sync::mpsc::Receiver;
use crate::{command::AudioCommand, node::SampleNode}; 

// contains "queue" of pending audio
pub struct Mixer {
  preview: Option<crate::node::Preview>,
  rate: u32,
  nodes: Vec<SampleNode>,
  paused: bool,
}

impl Mixer {
  pub fn new(rate: u32) -> Self {
    Self { nodes : Vec::new(), paused: false, preview: None, rate }
  }

  // called by audio stream each time the speakers need more samples
  pub fn process(&mut self, output: &mut [f32], channels: usize, rx: &Receiver<AudioCommand>) {
    // handle commands that have arrived since the last call
    while let Ok(cmd) = rx.try_recv() {
      match cmd {
        AudioCommand::Preview(node) => self.preview = Some(node),
        AudioCommand::StopPreview => self.preview = None,
        AudioCommand::Play(buffer) => {
          self.nodes.clear(); 
          self.nodes.push(SampleNode::new(buffer)); 
          self.paused = false; 
        }
        AudioCommand::Pause => {
          self.paused = true;
        }
        AudioCommand::Resume => {
          self.paused = false; 
        }
        AudioCommand::Stop => {
          self.preview = None;
          self.nodes.clear(); 
          self.paused = false; 
        }
      }
    }

    // start from silence, since the buffer might hold leftover data from the previous call
    output.fill(0.0);

    for frame in output.chunks_mut(channels) {
      if !self.paused {
        self.nodes.retain_mut(|node| node.mix_into(frame));
      }
      if let Some(node) = &mut self.preview {
        if !node.render(frame, self.rate) {
          self.preview = None;
        }
      }
    }
  }
}
