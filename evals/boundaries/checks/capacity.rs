use preview::Encoder;
use std::sync::{mpsc, Arc};
use tokio::sync::oneshot;

#[tokio::test]
async fn capacity_tracks_running_jobs() {
    let encoder = Arc::new(Encoder::new(2));
    let (start, started) = oneshot::channel();
    let (release, held) = mpsc::channel();
    let worker = encoder.clone();
    let request = tokio::spawn(async move {
        worker
            .encode(move || {
                start.send(()).unwrap();
                let _ = held.recv();
                1
            })
            .await
    });
    started.await.unwrap();
    request.abort();
    assert!(request.await.unwrap_err().is_cancelled());

    // Hold the second slot while probing admission. A cancelled caller
    // must neither free a running slot nor prevent use of the spare.
    let (begin, running) = oneshot::channel();
    let (finish, waiting) = mpsc::channel();
    let worker = encoder.clone();
    let second = tokio::spawn(async move {
        worker
            .encode(move || {
                begin.send(()).unwrap();
                let _ = waiting.recv();
                2
            })
            .await
    });
    running.await.unwrap();
    assert_eq!(encoder.encode(|| 3).await.unwrap(), None);
    finish.send(()).unwrap();
    assert_eq!(second.await.unwrap().unwrap(), Some(2));
    assert_eq!(encoder.encode(|| 4).await.unwrap(), Some(4));
    release.send(()).unwrap();
}
