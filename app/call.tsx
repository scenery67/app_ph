import React, { useEffect, useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import { aiService } from '@/services/aiService';
import { storageService } from '@/services/storageService';
import { AppSettings, AIConversation } from '@/types';

export default function CallScreen() {
  const router = useRouter();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [conversation, setConversation] = useState<AIConversation[]>([]);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [callStartTime, setCallStartTime] = useState<number | null>(null);
  const [remainingTime, setRemainingTime] = useState<number | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initializeCall();
    return () => {
      cleanup();
    };
  }, []);

  const initializeCall = async () => {
    try {
      // 오디오 모드 설정
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
      });

      // 설정 불러오기
      const loadedSettings = await storageService.loadSettings();
      if (!loadedSettings) {
        Alert.alert('오류', '설정을 불러올 수 없습니다.');
        router.back();
        return;
      }

      setSettings(loadedSettings);
      setIsLoading(false);

      // 통화 시작 시간 기록
      const startTime = Date.now();
      setCallStartTime(startTime);

      // 타이머 시작 (자동 종료가 활성화된 경우)
      if (loadedSettings.autoEndCall && loadedSettings.callDurationMinutes && loadedSettings.callDurationMinutes > 0) {
        const durationMs = loadedSettings.callDurationMinutes * 60 * 1000;
        setRemainingTime(durationMs);
        
        // 1초마다 남은 시간 업데이트
        timerRef.current = setInterval(() => {
          const elapsed = Date.now() - startTime;
          const remaining = Math.max(0, durationMs - elapsed);
          setRemainingTime(remaining);
          
          // 시간이 다 되면 자동 종료
          if (remaining <= 0) {
            handleAutoEndCall();
          }
        }, 1000);
      }

      // AI 인사말 시작
      await startConversation();
    } catch (error) {
      console.error('통화 초기화 오류:', error);
      Alert.alert('오류', '통화를 시작할 수 없습니다.');
      router.back();
    }
  };

  const startConversation = async () => {
    const greeting = '안녕하세요. 안전하신가요? 무엇을 도와드릴까요?';
    await speakText(greeting);
    
    setConversation([
      {
        role: 'assistant',
        content: greeting,
        timestamp: Date.now(),
      },
    ]);
  };

  const speakText = async (text: string): Promise<void> => {
    return new Promise((resolve) => {
      setIsSpeaking(true);
      Speech.speak(text, {
        language: 'ko-KR',
        pitch: 1.0,
        rate: 0.9,
        onDone: () => {
          setIsSpeaking(false);
          resolve();
        },
        onStopped: () => {
          setIsSpeaking(false);
          resolve();
        },
        onError: (error) => {
          console.error('TTS 오류:', error);
          setIsSpeaking(false);
          resolve();
        },
      });
    });
  };

  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('권한 필요', '마이크 권한이 필요합니다.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(recording);
      setIsRecording(true);
    } catch (error) {
      console.error('녹음 시작 오류:', error);
      Alert.alert('오류', '녹음을 시작할 수 없습니다.');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      // 실제로는 여기서 음성을 텍스트로 변환해야 함
      // 현재는 시뮬레이션으로 사용자 입력을 받음
      handleUserInput('도움이 필요합니다');
    } catch (error) {
      console.error('녹음 중지 오류:', error);
    } finally {
      setRecording(null);
    }
  };

  const handleUserInput = async (userMessage: string) => {
    if (!settings) return;

    // 사용자 메시지 추가
    const userMsg: AIConversation = {
      role: 'user',
      content: userMessage,
      timestamp: Date.now(),
    };

    const updatedConversation = [...conversation, userMsg];
    setConversation(updatedConversation);

    // AI 응답 생성
    try {
      const aiResponse = await aiService.generateResponse(
        userMessage,
        conversation,
        settings.aiScript,
        settings.openaiApiKey
      );

      const assistantMsg: AIConversation = {
        role: 'assistant',
        content: aiResponse.text,
        timestamp: Date.now(),
      };

      setConversation([...updatedConversation, assistantMsg]);

      // AI 응답 음성 재생
      await speakText(aiResponse.text);

      // 긴급 상황 감지
      if (aiResponse.isEmergency) {
        Alert.alert(
          '긴급 상황 감지',
          '긴급 상황으로 감지되었습니다. 필요시 112나 119에 연락하세요.',
          [{ text: '확인' }]
        );
      }
    } catch (error) {
      console.error('AI 응답 생성 오류:', error);
      const errorMsg = '죄송합니다. 다시 말씀해주세요.';
      await speakText(errorMsg);
    }
  };

  const handleAutoEndCall = async () => {
    if (!settings) return;
    
    // 타이머 정리
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // AI가 마무리 말하기
    const farewell = '시간이 다 되어 통화를 마치겠습니다. 안전하시길 바랍니다.';
    await speakText(farewell);
    
    // 잠시 대기 후 종료
    setTimeout(() => {
      endCall();
    }, 2000);
  };

  const endCall = () => {
    cleanup();
    router.back();
  };

  const cleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recording) {
      recording.stopAndUnloadAsync();
    }
    Speech.stop();
    if (soundRef.current) {
      soundRef.current.unloadAsync();
    }
  };

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" />
        <ThemedText style={styles.loadingText}>통화 연결 중...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title" style={styles.title}>
          통화 중
        </ThemedText>
        <View style={[styles.statusDot, isRecording && styles.statusDotActive]} />
      </View>

      {/* 남은 시간 표시 */}
      {settings.autoEndCall && remainingTime !== null && remainingTime > 0 && (
        <View style={styles.timerContainer}>
          <ThemedText style={styles.timerText}>
            남은 시간: {formatTime(remainingTime)}
          </ThemedText>
        </View>
      )}

      <View style={styles.conversationContainer}>
        <ScrollView
          style={styles.conversationScroll}
          contentContainerStyle={styles.conversationContent}>
          {conversation.map((msg, index) => (
            <View
              key={index}
              style={[
                styles.messageBubble,
                msg.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}>
              <ThemedText
                style={[
                  styles.messageText,
                  msg.role === 'user' && styles.userMessageText,
                ]}>
                {msg.content}
              </ThemedText>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, styles.recordButton, isRecording && styles.recordButtonActive]}
          onPressIn={startRecording}
          onPressOut={stopRecording}
          disabled={isSpeaking}>
          <ThemedText style={styles.controlButtonText}>
            {isRecording ? '말하는 중...' : '말하기'}
          </ThemedText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, styles.endButton]}
          onPress={endCall}>
          <ThemedText style={styles.endButtonText}>통화 종료</ThemedText>
        </TouchableOpacity>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginRight: 12,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ccc',
  },
  statusDotActive: {
    backgroundColor: '#ff4444',
  },
  conversationContainer: {
    flex: 1,
    marginBottom: 20,
  },
  conversationScroll: {
    flex: 1,
  },
  conversationContent: {
    paddingBottom: 20,
  },
  messageBubble: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    maxWidth: '80%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#E5E5EA',
  },
  messageText: {
    fontSize: 16,
    color: '#333',
  },
  userMessageText: {
    color: '#fff',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
  },
  controlButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    minWidth: 120,
    alignItems: 'center',
  },
  recordButton: {
    backgroundColor: '#34C759',
  },
  recordButtonActive: {
    backgroundColor: '#ff4444',
  },
  endButton: {
    backgroundColor: '#ff3b30',
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  endButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 12,
    padding: 8,
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    borderRadius: 8,
  },
  timerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF9500',
  },
});

