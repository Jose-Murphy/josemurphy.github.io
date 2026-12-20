// The checkpoints are readings from specific frames in the 30 fps MATLAB export.
const movie = document.querySelector('.movie video');
const samples = Array.from(document.querySelectorAll('.samples a'));
if (movie && movie.canPlayType('video/mp4')) {
  let pendingFrame = null;
  function seekToReading() {
    if (pendingFrame === null) return;
    movie.currentTime = (pendingFrame + 0.5) / 30;
    pendingFrame = null;
  }
  movie.addEventListener('loadedmetadata', seekToReading);
  samples.forEach(link => link.addEventListener('click', event => {
    if (movie.error || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    movie.pause();
    pendingFrame = Number(link.dataset.frame);
    if (movie.readyState >= 1) seekToReading();
    else movie.load();
  }));
  function highlight() {
    const frame = Math.min(899, Math.floor(movie.currentTime * 30));
    for (const link of samples) {
      if (Number(link.dataset.frame) === frame) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }
  movie.addEventListener('timeupdate', highlight);
  movie.addEventListener('seeked', highlight);
}
