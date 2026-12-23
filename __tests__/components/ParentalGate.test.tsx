import { act, fireEvent, render } from '@testing-library/react-native';

import { ParentalGate } from '@/components/parental-gate';

function parseProduct(promptText: string): number {
  const match = promptText.match(/(\d+)\D+(\d+)/);
  if (!match) {
    throw new Error(`Could not parse multiplication prompt: "${promptText}"`);
  }
  return Number(match[1]) * Number(match[2]);
}

function getWrongAnswerDigits(promptText: string): string[] {
  const answer = parseProduct(promptText);
  const wrong = answer === 1 ? '2' : '1';
  return wrong.split('');
}

describe('<ParentalGate />', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('locks submission for 20s after 3 wrong answers, then unlocks on correct answer', async () => {
    const onSuccess = jest.fn();
    const onCancel = jest.fn();

    const screen = await render(
      <ParentalGate visible onSuccess={onSuccess} onCancel={onCancel} />,
    );

    // 3 consecutive wrong attempts trigger the 20-second cooldown lock.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const promptNode = screen.getByTestId('gate-math-prompt');
      const promptText = String(promptNode.props.children);
      for (const digit of getWrongAnswerDigits(promptText)) {
        await fireEvent.press(screen.getByTestId(`gate-key-${digit}`));
      }
      await fireEvent.press(screen.getByTestId('gate-submit-btn'));
    }

    expect(screen.getByTestId('gate-cooldown-banner')).toBeTruthy();
    expect(screen.getByText('Quick Pause')).toBeTruthy();
    expect(onSuccess).not.toHaveBeenCalled();

    // Submission button must remain disabled while cooldown is active.
    const submitLocked = screen.getByTestId('gate-submit-btn');
    expect(submitLocked.props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(submitLocked);
    expect(onSuccess).not.toHaveBeenCalled();

    // Advance timers 1s at a time across the full 20-second cooldown interval.
    for (let sec = 0; sec < 20; sec += 1) {
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
    }

    expect(screen.queryByTestId('gate-cooldown-banner')).toBeNull();
    const freshPromptNode = screen.getByTestId('gate-math-prompt');
    const correctAnswer = String(parseProduct(String(freshPromptNode.props.children)));

    for (const digit of correctAnswer.split('')) {
      await fireEvent.press(screen.getByTestId(`gate-key-${digit}`));
    }
    await fireEvent.press(screen.getByTestId('gate-submit-btn'));

    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});
