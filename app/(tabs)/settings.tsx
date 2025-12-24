import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DEFAULT_AI_SCRIPT, DEFAULT_SCRIPTS } from '@/constants/config';
import { phoneService } from '@/services/phoneService';
import { storageService } from '@/services/storageService';
import { AIScript, AppSettings } from '@/types';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

export default function SettingsScreen() {
  const [settings, setSettings] = useState<AppSettings>({
    triggerType: 'manual',
    phoneNumber: '',
    aiScript: DEFAULT_AI_SCRIPT,
    selectedScriptId: 'security',
    aiScripts: [],
    aiModel: 'openai',
    isEnabled: true,
    callDurationMinutes: 5,
    autoEndCall: false,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [showScriptModal, setShowScriptModal] = useState(false);
  const [editingScript, setEditingScript] = useState<AIScript | null>(null);
  const [scriptName, setScriptName] = useState('');
  const [scriptContent, setScriptContent] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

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
          aiScripts: loadedSettings.aiScripts || [],
          selectedScriptId: loadedSettings.selectedScriptId || 'security',
          aiScript: selectedScript?.content || loadedSettings.aiScript || DEFAULT_AI_SCRIPT,
        });
      } else {
        // 기본 설정 생성
        const defaultSettings: AppSettings = {
          triggerType: 'manual',
          phoneNumber: '',
          aiScript: DEFAULT_SCRIPTS[0].content,
          selectedScriptId: 'security',
          aiScripts: [],
          aiModel: 'openai',
          isEnabled: true,
          callDurationMinutes: 5,
          autoEndCall: false,
        };
        await storageService.saveSettings(defaultSettings);
        setSettings(defaultSettings);
      }
    } catch (error) {
      console.error('설정 불러오기 오류:', error);
    }
  };

  const getAllScripts = (): AIScript[] => {
    return [...DEFAULT_SCRIPTS, ...(settings.aiScripts || [])];
  };

  const selectScript = (scriptId: string) => {
    const allScripts = getAllScripts();
    const selectedScript = allScripts.find((s) => s.id === scriptId);
    if (selectedScript) {
      setSettings({
        ...settings,
        selectedScriptId: scriptId,
        aiScript: selectedScript.content,
      });
    }
  };

  const openAddScriptModal = () => {
    setEditingScript(null);
    setScriptName('');
    setScriptContent('');
    setShowScriptModal(true);
  };

  const openEditScriptModal = (script: AIScript) => {
    if (script.isDefault) {
      Alert.alert('알림', '기본 제공 스크립트는 편집할 수 없습니다. 복사하여 새로 만드세요.');
      return;
    }
    setEditingScript(script);
    setScriptName(script.name);
    setScriptContent(script.content);
    setShowScriptModal(true);
  };

  const saveScript = () => {
    if (!scriptName.trim()) {
      Alert.alert('오류', '스크립트 이름을 입력해주세요.');
      return;
    }
    if (!scriptContent.trim()) {
      Alert.alert('오류', '스크립트 내용을 입력해주세요.');
      return;
    }

    const allScripts = settings.aiScripts || [];
    let updatedScripts: AIScript[];

    if (editingScript) {
      // 편집
      updatedScripts = allScripts.map((s) =>
        s.id === editingScript.id
          ? { ...s, name: scriptName.trim(), content: scriptContent.trim() }
          : s
      );
    } else {
      // 추가
      const newScript: AIScript = {
        id: `custom_${Date.now()}`,
        name: scriptName.trim(),
        content: scriptContent.trim(),
        isDefault: false,
      };
      updatedScripts = [...allScripts, newScript];
    }

    setSettings({
      ...settings,
      aiScripts: updatedScripts,
    });
    setShowScriptModal(false);
  };

  const deleteScript = (script: AIScript) => {
    if (script.isDefault) {
      Alert.alert('알림', '기본 제공 스크립트는 삭제할 수 없습니다.');
      return;
    }

    Alert.alert('삭제 확인', `"${script.name}" 스크립트를 삭제하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () => {
          const updatedScripts = (settings.aiScripts || []).filter(
            (s) => s.id !== script.id
          );
          setSettings({
            ...settings,
            aiScripts: updatedScripts,
            // 삭제한 스크립트가 선택되어 있었다면 기본 스크립트로 변경
            selectedScriptId:
              settings.selectedScriptId === script.id
                ? 'security'
                : settings.selectedScriptId,
            aiScript:
              settings.selectedScriptId === script.id
                ? DEFAULT_SCRIPTS[0].content
                : settings.aiScript,
          });
        },
      },
    ]);
  };

  const duplicateScript = (script: AIScript) => {
    const newScript: AIScript = {
      id: `custom_${Date.now()}`,
      name: `${script.name} (복사본)`,
      content: script.content,
      isDefault: false,
    };
    setSettings({
      ...settings,
      aiScripts: [...(settings.aiScripts || []), newScript],
    });
    Alert.alert('성공', '스크립트가 복사되었습니다.');
  };

  const saveSettings = async () => {
    if (!settings.phoneNumber) {
      Alert.alert('오류', '전화번호를 입력해주세요.');
      return;
    }

    if (!phoneService.isValidPhoneNumber(settings.phoneNumber)) {
      Alert.alert('오류', '올바른 전화번호 형식이 아닙니다.');
      return;
    }

    setIsSaving(true);
    try {
      const formattedPhone = phoneService.formatPhoneNumber(settings.phoneNumber);
      const updatedSettings = { ...settings, phoneNumber: formattedPhone };
      await storageService.saveSettings(updatedSettings);
      setSettings(updatedSettings);
      Alert.alert('성공', '설정이 저장되었습니다.');
    } catch (error) {
      console.error('설정 저장 오류:', error);
      Alert.alert('오류', '설정 저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateSetting = <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const allScripts = getAllScripts();
  const selectedScript = allScripts.find(
    (s) => s.id === (settings.selectedScriptId || 'security')
  );

  return (
    <ThemedView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <ThemedText type="title" style={styles.title}>
          설정
        </ThemedText>

        {/* 활성화 토글 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle">앱 활성화</ThemedText>
            <Switch
              value={settings.isEnabled}
              onValueChange={(value) => updateSetting('isEnabled', value)}
            />
          </View>
        </View>

        {/* 전화번호 설정 */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            전화번호
          </ThemedText>
          <TextInput
            style={styles.input}
            value={settings.phoneNumber}
            onChangeText={(text) => updateSetting('phoneNumber', text)}
            placeholder="010-1234-5678"
            keyboardType="phone-pad"
            placeholderTextColor="#999"
          />
          <ThemedText style={styles.hint}>
            자신의 전화번호를 입력하세요
          </ThemedText>
        </View>

        {/* 트리거 설정 */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            트리거 설정
          </ThemedText>
          <TouchableOpacity
            style={[
              styles.optionButton,
              settings.triggerType === 'app_launch' && styles.optionButtonActive,
            ]}
            onPress={() => updateSetting('triggerType', 'app_launch')}>
            <ThemedText
              style={[
                styles.optionText,
                settings.triggerType === 'app_launch' && styles.optionTextActive,
              ]}>
              앱 실행 시
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.optionButton,
              settings.triggerType === 'double_tap_back' && styles.optionButtonActive,
            ]}
            onPress={() => updateSetting('triggerType', 'double_tap_back')}>
            <ThemedText
              style={[
                styles.optionText,
                settings.triggerType === 'double_tap_back' && styles.optionTextActive,
              ]}>
              뒷면 더블탭
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.optionButton,
              settings.triggerType === 'manual' && styles.optionButtonActive,
            ]}
            onPress={() => updateSetting('triggerType', 'manual')}>
            <ThemedText
              style={[
                styles.optionText,
                settings.triggerType === 'manual' && styles.optionTextActive,
              ]}>
              수동 실행
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* AI 모델 설정 */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            AI 모델
          </ThemedText>
          <TouchableOpacity
            style={[
              styles.optionButton,
              settings.aiModel === 'openai' && styles.optionButtonActive,
            ]}
            onPress={() => updateSetting('aiModel', 'openai')}>
            <ThemedText
              style={[
                styles.optionText,
                settings.aiModel === 'openai' && styles.optionTextActive,
              ]}>
              OpenAI (GPT-4o-mini)
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.optionButton,
              settings.aiModel === 'local' && styles.optionButtonActive,
            ]}
            onPress={() => updateSetting('aiModel', 'local')}>
            <ThemedText
              style={[
                styles.optionText,
                settings.aiModel === 'local' && styles.optionTextActive,
              ]}>
              로컬 모델 (기본 응답)
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* OpenAI API 키 */}
        {settings.aiModel === 'openai' && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              OpenAI API 키 (선택사항)
            </ThemedText>
            <TextInput
              style={styles.input}
              value={settings.openaiApiKey || ''}
              onChangeText={(text) => updateSetting('openaiApiKey', text)}
              placeholder="sk-..."
              secureTextEntry
              placeholderTextColor="#999"
            />
            <ThemedText style={styles.hint}>
              API 키가 없으면 기본 응답을 사용합니다
            </ThemedText>
          </View>
        )}

        {/* 통화 시간 설정 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              통화 시간 설정
            </ThemedText>
            <Switch
              value={settings.autoEndCall ?? false}
              onValueChange={(value) => updateSetting('autoEndCall', value)}
            />
          </View>
          {settings.autoEndCall && (
            <>
              <View style={styles.durationContainer}>
                <TextInput
                  style={styles.durationInput}
                  value={settings.callDurationMinutes?.toString() || '5'}
                  onChangeText={(text) => {
                    const minutes = parseInt(text) || 0;
                    if (minutes >= 0 && minutes <= 60) {
                      updateSetting('callDurationMinutes', minutes);
                    }
                  }}
                  placeholder="5"
                  keyboardType="number-pad"
                  placeholderTextColor="#999"
                />
                <ThemedText style={styles.durationLabel}>분</ThemedText>
              </View>
              <ThemedText style={styles.hint}>
                설정한 시간이 지나면 AI가 자동으로 통화를 종료합니다. (0분 = 무제한)
              </ThemedText>
              <View style={styles.quickDurationButtons}>
                <TouchableOpacity
                  style={styles.quickButton}
                  onPress={() => updateSetting('callDurationMinutes', 3)}>
                  <ThemedText style={styles.quickButtonText}>3분</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickButton}
                  onPress={() => updateSetting('callDurationMinutes', 5)}>
                  <ThemedText style={styles.quickButtonText}>5분</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickButton}
                  onPress={() => updateSetting('callDurationMinutes', 10)}>
                  <ThemedText style={styles.quickButtonText}>10분</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickButton}
                  onPress={() => updateSetting('callDurationMinutes', 0)}>
                  <ThemedText style={styles.quickButtonText}>무제한</ThemedText>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* AI 스크립트 선택 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              AI 스크립트
            </ThemedText>
            <TouchableOpacity
              style={styles.addButton}
              onPress={openAddScriptModal}>
              <ThemedText style={styles.addButtonText}>+ 추가</ThemedText>
            </TouchableOpacity>
          </View>

          {/* 스크립트 목록 */}
          {allScripts.map((script) => (
            <View key={script.id} style={styles.scriptItem}>
              <TouchableOpacity
                style={[
                  styles.scriptButton,
                  settings.selectedScriptId === script.id && styles.scriptButtonActive,
                ]}
                onPress={() => selectScript(script.id)}>
                <View style={styles.scriptButtonContent}>
                  <ThemedText
                    style={[
                      styles.scriptName,
                      settings.selectedScriptId === script.id && styles.scriptNameActive,
                    ]}>
                    {script.name}
                    {script.isDefault && (
                      <ThemedText style={styles.defaultBadge}> (기본)</ThemedText>
                    )}
                  </ThemedText>
                  {settings.selectedScriptId === script.id && (
                    <ThemedText style={styles.checkmark}>✓</ThemedText>
                  )}
                </View>
              </TouchableOpacity>
              <View style={styles.scriptActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => duplicateScript(script)}>
                  <ThemedText style={styles.actionButtonText}>복사</ThemedText>
                </TouchableOpacity>
                {!script.isDefault && (
                  <>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => openEditScriptModal(script)}>
                      <ThemedText style={styles.actionButtonText}>편집</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => deleteScript(script)}>
                      <ThemedText style={styles.deleteButtonText}>삭제</ThemedText>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          ))}

          {/* 선택된 스크립트 미리보기 */}
          {selectedScript && (
            <View style={styles.previewContainer}>
              <ThemedText style={styles.previewTitle}>
                선택된 스크립트: {selectedScript.name}
              </ThemedText>
              <ScrollView style={styles.previewContent}>
                <ThemedText style={styles.previewText}>
                  {selectedScript.content}
                </ThemedText>
              </ScrollView>
            </View>
          )}
        </View>

        {/* 저장 버튼 */}
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={saveSettings}
          disabled={isSaving}>
          <ThemedText style={styles.saveButtonText}>
            {isSaving ? '저장 중...' : '설정 저장'}
          </ThemedText>
        </TouchableOpacity>
      </ScrollView>

      {/* 스크립트 추가/편집 모달 */}
      <Modal
        visible={showScriptModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowScriptModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <ThemedText type="title" style={styles.modalTitle}>
                {editingScript ? '스크립트 편집' : '새 스크립트 추가'}
              </ThemedText>
              <TouchableOpacity
                onPress={() => setShowScriptModal(false)}
                style={styles.closeButton}>
                <ThemedText style={styles.closeButtonText}>✕</ThemedText>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <View style={styles.modalSection}>
                <ThemedText style={styles.modalLabel}>스크립트 이름</ThemedText>
                <TextInput
                  style={styles.modalInput}
                  value={scriptName}
                  onChangeText={setScriptName}
                  placeholder="예: 우울증 상담"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.modalSection}>
                <ThemedText style={styles.modalLabel}>스크립트 내용</ThemedText>
                <TextInput
                  style={styles.modalTextArea}
                  value={scriptContent}
                  onChangeText={setScriptContent}
                  placeholder="AI에게 전달할 지시사항을 입력하세요"
                  multiline
                  numberOfLines={15}
                  textAlignVertical="top"
                  placeholderTextColor="#999"
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowScriptModal(false)}>
                <ThemedText style={styles.modalCancelButtonText}>취소</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={saveScript}>
                <ThemedText style={styles.modalSaveButtonText}>저장</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 150,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  hint: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 4,
  },
  optionButton: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  optionButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#E3F2FD',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
  },
  optionTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  addButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#007AFF',
    borderRadius: 6,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  scriptItem: {
    marginBottom: 12,
  },
  scriptButton: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  scriptButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#E3F2FD',
  },
  scriptButtonContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scriptName: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  scriptNameActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  defaultBadge: {
    fontSize: 12,
    opacity: 0.6,
    fontWeight: 'normal',
  },
  checkmark: {
    fontSize: 20,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  scriptActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  actionButtonText: {
    fontSize: 12,
    color: '#333',
  },
  deleteButton: {
    backgroundColor: '#ffebee',
  },
  deleteButtonText: {
    color: '#d32f2f',
  },
  previewContainer: {
    marginTop: 16,
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  previewContent: {
    maxHeight: 150,
  },
  previewText: {
    fontSize: 12,
    opacity: 0.7,
  },
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  durationInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    width: 80,
    marginRight: 8,
    backgroundColor: '#fff',
    textAlign: 'center',
  },
  durationLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  quickDurationButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  quickButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  quickButtonText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // 모달 스타일
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#666',
  },
  modalScroll: {
    flex: 1,
    padding: 20,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  modalTextArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 200,
    backgroundColor: '#fff',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  modalCancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  modalCancelButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  modalSaveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  modalSaveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
