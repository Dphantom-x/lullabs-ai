export const movementVocabulary = [
  { text: 'JUMP UP AND DOWN!', emoji: '⬆️', energy: 'high' },
  { text: 'WIGGLE YOUR ARMS!', emoji: '🙌', energy: 'medium' },
  { text: 'SPIN AROUND!', emoji: '💫', energy: 'high' },
  { text: 'CLAP YOUR HANDS!', emoji: '👏', energy: 'medium' },
  { text: 'STOMP YOUR FEET!', emoji: '🦶', energy: 'high' },
  { text: 'TOUCH YOUR TOES!', emoji: '🦶', energy: 'low' },
  { text: 'MARCH IN PLACE!', emoji: '🚶', energy: 'medium' },
  { text: 'FLAP YOUR WINGS!', emoji: '🦋', energy: 'medium' },
  { text: 'REACH FOR THE STARS!', emoji: '⭐', energy: 'medium' },
  { text: 'WAVE YOUR HANDS!', emoji: '👋', energy: 'low' },
  { text: 'DO A SILLY DANCE!', emoji: '💃', energy: 'high' },
  { text: 'SHAKE SHAKE SHAKE!', emoji: '🎉', energy: 'high' },
  { text: 'TAKE A BIG BOW!', emoji: '🎭', energy: 'low' }
];

export function sequenceMovements(durationSeconds, bpm = 120) {
  const beatInterval = 60 / bpm;
  const movementDuration = beatInterval * 8;
  const movements = [];
  let currentTime = 0;

  while (currentTime < durationSeconds - 5) {
    const randomIdx = Math.floor(Math.random() * movementVocabulary.length);
    const movement = movementVocabulary[randomIdx];
    movements.push({
      ...movement,
      startTime: currentTime,
      duration: movementDuration
    });
    currentTime += movementDuration;
  }

  movements.push({
    text: 'YOU DID IT!',
    emoji: '🏆',
    energy: 'celebration',
    startTime: currentTime,
    duration: 5
  });

  return movements;
}
