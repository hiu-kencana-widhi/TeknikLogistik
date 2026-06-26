/**
 * Play the auditory success feedback sound.
 */
export const playSuccessSound = () => {
  try {
    const audio = new Audio('/sound/success.mp3');
    audio.volume = 0.5;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((error) => {
        // Handle autoplay block by browser silently
        console.log('Audio playback postponed until user interaction:', error);
      });
    }
  } catch (error) {
    console.error('Failed to play success sound:', error);
  }
};
