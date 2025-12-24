// 설정 저장 서비스
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings } from '@/types';
import { STORAGE_KEYS } from '@/constants/config';

export const storageService = {
  // 설정 저장
  async saveSettings(settings: AppSettings): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (error) {
      console.error('설정 저장 실패:', error);
      throw error;
    }
  },

  // 설정 불러오기
  async loadSettings(): Promise<AppSettings | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('설정 불러오기 실패:', error);
      return null;
    }
  },

  // 통화 기록 저장
  async saveCallHistory(history: any[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CALL_HISTORY, JSON.stringify(history));
    } catch (error) {
      console.error('통화 기록 저장 실패:', error);
    }
  },

  // 통화 기록 불러오기
  async loadCallHistory(): Promise<any[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CALL_HISTORY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('통화 기록 불러오기 실패:', error);
      return [];
    }
  },
};

