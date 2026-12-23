use crate::assets::AudioBuffer;

pub enum AudioCommand {
  Preview(crate::node::Preview),
  StopPreview,
  Play(AudioBuffer),
  Pause,
  Resume,
  Stop,
}
