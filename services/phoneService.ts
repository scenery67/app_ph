// 전화 걸기 서비스
import { Linking, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export const phoneService = {
  // 자기 자신에게 전화 걸기
  async callSelf(phoneNumber: string): Promise<boolean> {
    try {
      // 햅틱 피드백
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const phoneUrl = `tel:${phoneNumber}`;
      const canOpen = await Linking.canOpenURL(phoneUrl);

      if (canOpen) {
        await Linking.openURL(phoneUrl);
        return true;
      } else {
        console.error('전화 걸기 실패: URL을 열 수 없습니다');
        return false;
      }
    } catch (error) {
      console.error('전화 걸기 오류:', error);
      return false;
    }
  },

  // 전화번호 유효성 검사
  isValidPhoneNumber(phoneNumber: string): boolean {
    // 간단한 전화번호 형식 검사
    const phoneRegex = /^[0-9+\-\s()]+$/;
    return phoneRegex.test(phoneNumber) && phoneNumber.length >= 10;
  },

  // 전화번호 포맷팅 (하이픈 제거)
  formatPhoneNumber(phoneNumber: string): string {
    return phoneNumber.replace(/[-\s()]/g, '');
  },
};

