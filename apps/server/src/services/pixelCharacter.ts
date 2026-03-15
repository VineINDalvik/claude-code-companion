import type { CharacterState } from '@claude-companion/shared';

type StateChangeListener = (state: CharacterState, reason?: string) => void;

export class PixelCharacterService {
  private state: CharacterState = 'IDLE';
  private listeners: StateChangeListener[] = [];
  private idleTimeout: NodeJS.Timeout | null = null;
  private stateHistory: { state: CharacterState; timestamp: number; reason?: string }[] = [];

  getState(): CharacterState {
    return this.state;
  }

  setState(newState: CharacterState, reason?: string): void {
    if (this.state === newState) return;

    const previousState = this.state;
    this.state = newState;

    // Record state change
    this.stateHistory.push({
      state: newState,
      timestamp: Date.now(),
      reason
    });

    // Keep last 100 state changes
    if (this.stateHistory.length > 100) {
      this.stateHistory = this.stateHistory.slice(-100);
    }

    // Clear any existing timeout
    if (this.idleTimeout) {
      clearTimeout(this.idleTimeout);
      this.idleTimeout = null;
    }

    // Auto-transition to IDLE after some time
    if (newState === 'WORKING') {
      // After 30 seconds of working, check if still working
      this.idleTimeout = setTimeout(() => {
        if (this.state === 'WORKING') {
          // Still working, keep going
        }
      }, 30000);
    } else if (newState === 'IDLE') {
      // Clear the timeout
      if (this.idleTimeout) {
        clearTimeout(this.idleTimeout);
        this.idleTimeout = null;
      }
    }

    // Notify listeners
    this.listeners.forEach(listener => listener(newState, reason));
  }

  subscribe(listener: StateChangeListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  getStateHistory(): { state: CharacterState; timestamp: number; reason?: string }[] {
    return [...this.stateHistory];
  }

  // Force state for testing or manual control
  forceIdle(): void {
    this.setState('IDLE', 'Forced idle');
  }

  forceWorking(): void {
    this.setState('WORKING', 'Forced working');
  }

  forceWaiting(): void {
    this.setState('WAITING', 'Forced waiting');
  }
}
