export class TimerService {
  private timerId: NodeJS.Timeout | null = null;
  private deadline: number | null = null;
  private onExpireCallback: (() => void) | null = null;

  public start(durationSeconds: number, onExpire: () => void): number {
    this.cancel();
    this.onExpireCallback = onExpire;
    this.deadline = Date.now() + durationSeconds * 1000;

    this.timerId = setTimeout(() => {
      this.timerId = null;
      if (this.onExpireCallback) {
        const cb = this.onExpireCallback;
        this.onExpireCallback = null;
        cb();
      }
    }, durationSeconds * 1000);

    return this.deadline;
  }

  public cancel(): void {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.deadline = null;
    this.onExpireCallback = null;
  }

  public isExpired(): boolean {
    if (!this.deadline) return true;
    return Date.now() >= this.deadline;
  }

  public getDeadline(): number | null {
    return this.deadline;
  }

  public getTimeRemainingMs(): number {
    if (!this.deadline) return 0;
    return Math.max(0, this.deadline - Date.now());
  }
}
