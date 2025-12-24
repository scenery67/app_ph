// 터치 감지 서비스
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Device from 'expo-device';

export interface TouchEvent {
  type: 'double_tap_back' | 'long_press' | 'triple_tap';
  timestamp: number;
}

class TouchService {
  private lastTapTime: number = 0;
  private tapCount: number = 0;
  private doubleTapDelay: number = 300; // ms
  private isListening: boolean = false;
  private listeners: ((event: TouchEvent) => void)[] = [];

  // 뒷면 더블탭 감지 시작
  startDoubleTapDetection(onDetected: (event: TouchEvent) => void): void {
    if (this.isListening) return;

    this.isListening = true;
    this.listeners.push(onDetected);

    // Android에서 Accelerometer나 Gyroscope를 사용한 뒷면 탭 감지
    // 실제 구현은 네이티브 모듈이 필요할 수 있습니다
    // 여기서는 기본 구조만 제공
    this.setupBackTapDetection();
  }

  // 뒷면 탭 감지 설정
  private setupBackTapDetection(): void {
    // 실제 구현 필요:
    // - Android: Accelerometer/Gyroscope 센서 사용
    // - iOS: UIGestureRecognizer 또는 네이티브 모듈
    // 현재는 플레이스홀더
    console.log('뒷면 탭 감지 설정 (실제 구현 필요)');
  }

  // 탭 이벤트 처리
  handleTap(): void {
    const currentTime = Date.now();

    if (currentTime - this.lastTapTime < this.doubleTapDelay) {
      this.tapCount++;
      if (this.tapCount === 2) {
        // 더블탭 감지
        const event: TouchEvent = {
          type: 'double_tap_back',
          timestamp: currentTime,
        };
        this.notifyListeners(event);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        this.tapCount = 0;
      }
    } else {
      this.tapCount = 1;
    }

    this.lastTapTime = currentTime;
  }

  // 리스너에게 이벤트 알림
  private notifyListeners(event: TouchEvent): void {
    this.listeners.forEach((listener) => listener(event));
  }

  // 감지 중지
  stopDetection(): void {
    this.isListening = false;
    this.listeners = [];
    this.tapCount = 0;
  }

  // 리스너 제거
  removeListener(listener: (event: TouchEvent) => void): void {
    this.listeners = this.listeners.filter((l) => l !== listener);
  }
}

export const touchService = new TouchService();

