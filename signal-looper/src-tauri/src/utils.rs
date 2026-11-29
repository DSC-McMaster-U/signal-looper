use cpal::traits::HostTrait;

pub fn get_default_output_device() -> Result<cpal::Device, String> {
    cpal::default_host()
        .default_output_device()
        .ok_or_else(|| "No output device found".to_string())
}
