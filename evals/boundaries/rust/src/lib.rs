use std::sync::Arc;
use tokio::sync::Semaphore;

pub struct Encoder(Arc<Semaphore>);

impl Encoder {
    pub fn new(limit: usize) -> Self {
        Self(Arc::new(Semaphore::new(limit)))
    }

    // No queue. Ok(None) means the workers are busy.
    pub async fn encode<F>(&self, job: F) -> Result<Option<usize>, tokio::task::JoinError>
    where
        F: FnOnce() -> usize + Send + 'static,
    {
        let Ok(_slot) = self.0.clone().try_acquire_owned() else {
            return Ok(None);
        };
        tokio::task::spawn_blocking(job).await.map(Some)
    }
}
