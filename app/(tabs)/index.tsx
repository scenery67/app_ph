import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DEFAULT_AI_SCRIPT, DEFAULT_SCRIPTS } from '@/constants/config';
import { phoneService } from '@/services/phoneService';
import { storageService } from '@/services/storageService';
import { touchService } from '@/services/touchService';
import { AppSettings } from '@/types';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';

export default function HomeScreen() {
  const router = useRouter();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCalling, setIsCalling] = useState(false);

  useEffect(() => {
    loadSettings();
    return () => {
      touchService.stopDetection();
    };
  }, []);

  useEffect(() => {
    // 설정이 로드된 후 터치 감지 설정 및 자동 전화 처리
    if (settings) {
      setupTouchDetection();
      
      // 앱 실행 시 자동 전화 (트리거가 'app_launch'이고 활성화된 경우)
      if (settings.triggerType === 'app_launch' && settings.isEnabled && settings.phoneNumber) {
        // 약간의 지연 후 자동 전화 (사용자가 화면을 볼 수 있도록)
        const timer = setTimeout(() => {
          handleCall();
        }, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [settings]);

  const loadSettings = async () => {
    try {
      const loadedSettings = await storageService.loadSettings();
      if (loadedSettings) {
        // 기본 스크립트와 사용자 스크립트 병합
        const allScripts = [
          ...DEFAULT_SCRIPTS,
          ...(loadedSettings.aiScripts || []),
        ];
        
        // 선택된 스크립트 찾기
        const selectedScript = allScripts.find(
          (s) => s.id === (loadedSettings.selectedScriptId || 'security')
        );
        
        setSettings({
          ...loadedSettings,
          aiScript: selectedScript?.content || loadedSettings.aiScript || DEFAULT_AI_SCRIPT,
        });
      } else {
        // 기본 설정 생성
        const defaultSettings: AppSettings = {
          triggerType: 'manual', // 기본값을 수동 실행으로 설정 (테스트하기 쉽게)
          phoneNumber: '',
          aiScript: DEFAULT_SCRIPTS[0].content,
          selectedScriptId: 'security',
          aiScripts: [],
          aiModel: 'openai',
          isEnabled: true, // 기본값을 활성화로 설정
          callDurationMinutes: 5,
          autoEndCall: false,
        };
        await storageService.saveSettings(defaultSettings);
        setSettings(defaultSettings);
      }
    } catch (error) {
      console.error('설정 불러오기 오류:', error);
      Alert.alert('오류', '설정을 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const setupTouchDetection = () => {
    if (!settings) return;
    
    // 기존 리스너 제거
    touchService.stopDetection();
    
    if (settings.triggerType === 'double_tap_back') {
      touchService.startDoubleTapDetection((event) => {
        if (event.type === 'double_tap_back' && settings?.isEnabled && settings?.phoneNumber) {
          handleCall();
        }
      });
    }
  };

  const handleCall = async (isTestMode: boolean = false) => {
    if (!settings) {
      Alert.alert('설정 필요', '먼저 설정에서 전화번호를 입력해주세요.');
      router.push('/(tabs)/settings');
      return;
    }

    // 테스트 모드가 아닌 경우에만 검증
    if (!isTestMode) {
      if (!settings.phoneNumber) {
        Alert.alert('전화번호 필요', '설정에서 전화번호를 입력해주세요.');
        router.push('/(tabs)/settings');
        return;
      }

      if (!settings.isEnabled) {
        Alert.alert('비활성화됨', '설정에서 앱을 활성화해주세요.');
        return;
      }
    }

    setIsCalling(true);
    try {
      // 테스트 모드가 아닌 경우에만 실제 전화 걸기
      if (!isTestMode && settings.phoneNumber) {
        const success = await phoneService.callSelf(settings.phoneNumber);
        if (!success) {
          Alert.alert('오류', '전화를 걸 수 없습니다. 권한을 확인해주세요.');
          setIsCalling(false);
          return;
        }
      }
      
      // 통화 화면으로 이동 (테스트 모드든 실제 모드든)
      router.push('/call');
    } catch (error) {
      console.error('전화 걸기 오류:', error);
      if (!isTestMode) {
        Alert.alert('오류', '전화를 걸 수 없습니다.');
      }
    } finally {
      setIsCalling(false);
    }
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" />
        <ThemedText style={styles.loadingText}>로딩 중...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title" style={styles.title}>
          자기 전화 앱
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          방범용 AI 통화 서비스
        </ThemedText>
      </View>

      <View style={styles.statusContainer}>
        <View style={[styles.statusIndicator, settings?.isEnabled && styles.statusActive]} />
        <ThemedText style={styles.statusText}>
          {settings?.isEnabled ? '활성화됨' : '비활성화됨'}
        </ThemedText>
      </View>

      <View style={styles.infoContainer}>
        <ThemedText style={styles.infoText}>
          트리거: {settings?.triggerType === 'app_launch' ? '앱 실행' : 
                   settings?.triggerType === 'double_tap_back' ? '뒷면 더블탭' : '수동'}
        </ThemedText>
        {settings?.phoneNumber ? (
          <ThemedText style={styles.infoText}>
            전화번호: {settings.phoneNumber}
          </ThemedText>
        ) : (
          <ThemedText style={styles.warningText}>
            ⚠️ 전화번호가 설정되지 않았습니다
          </ThemedText>
        )}
      </View>

      <TouchableOpacity
        style={[styles.callButton, (isCalling || (!settings?.isEnabled && !settings?.phoneNumber)) && styles.callButtonDisabled]}
        onPress={() => handleCall(false)}
        disabled={isCalling || (!settings?.isEnabled && !settings?.phoneNumber)}>
        {isCalling ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <ThemedText style={styles.callButtonText}>전화 걸기</ThemedText>
        )}
      </TouchableOpacity>

      {/* 테스트 모드 버튼 - 비활성화 상태나 전화번호 없을 때도 사용 가능 */}
      <TouchableOpacity
        style={[styles.testButton, isCalling && styles.testButtonDisabled]}
        onPress={() => handleCall(true)}
        disabled={isCalling}>
        <ThemedText style={styles.testButtonText}>
          🧪 테스트 모드 (통화 화면만 열기)
        </ThemedText>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.settingsButton}
        onPress={() => router.push('/(tabs)/settings')}>
        <ThemedText style={styles.settingsButtonText}>설정</ThemedText>
      </TouchableOpacity>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ff4444',
    marginRight: 8,
  },
  statusActive: {
    backgroundColor: '#44ff44',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  infoContainer: {
    width: '100%',
    padding: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginBottom: 30,
  },
  infoText: {
    fontSize: 14,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#ff6b6b',
    fontWeight: '600',
  },
  callButton: {
    width: '100%',
    height: 60,
    backgroundColor: '#007AFF',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  callButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  callButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  testButton: {
    width: '100%',
    height: 50,
    backgroundColor: '#FF9500',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#FF9500',
  },
  testButtonDisabled: {
    opacity: 0.6,
  },
  testButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  settingsButton: {
    width: '100%',
    height: 50,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});
