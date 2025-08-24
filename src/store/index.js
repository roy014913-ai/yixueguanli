// src/store/index.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// 定义状态类型
const initialState = {
  // 当前选中的患者
  selectedPatient: null,

  // 处方向导状态
  prescriptionWizard: {
    currentStep: 1,
    totalSteps: 3,
    draftData: {
      patientId: null,
      type: 'chinese', // 'chinese' 或 'western'
      formulas: [],
      herbs: [],
      westernMedicines: [],
      diagnosis: '',
      dosageInstructions: '',
      notes: ''
    }
  },

  // 用户偏好设置
  userPreferences: {
    theme: 'light',
    language: 'zh-CN',
    fontSize: 14,
    notificationEnabled: true
  }
};

// 创建状态管理store
const useAppStore = create(
  persist(
    (set, get) => ({
      ...initialState,

      // 患者相关actions
      setSelectedPatient: (patient) => {
        set({ selectedPatient: patient });
        // 如果选择了患者，自动设置到处方草稿数据
        if (patient) {
          const { prescriptionWizard } = get();
          set({
            prescriptionWizard: {
              ...prescriptionWizard,
              draftData: {
                ...prescriptionWizard.draftData,
                patientId: patient.id
              }
            }
          });
        }
      },

      clearSelectedPatient: () => set({ selectedPatient: null }),

      // 处方向导相关actions
      setPrescriptionWizardStep: (step) => {
        const { prescriptionWizard } = get();
        set({
          prescriptionWizard: {
            ...prescriptionWizard,
            currentStep: step
          }
        });
      },

      updatePrescriptionDraft: (data) => {
        const { prescriptionWizard } = get();
        set({
          prescriptionWizard: {
            ...prescriptionWizard,
            draftData: {
              ...prescriptionWizard.draftData,
              ...data
            }
          }
        });
      },

      resetPrescriptionWizard: () => {
        set({
          prescriptionWizard: initialState.prescriptionWizard
        });
      },

      // 用户偏好设置相关actions
      updateUserPreferences: (preferences) => {
        const { userPreferences } = get();
        set({
          userPreferences: {
            ...userPreferences,
            ...preferences
          }
        });
      },

      // 重置所有状态
      resetAllState: () => set(initialState)
    }),
    {
      name: 'clinic-management-app', // 存储在localStorage中的键名
      partialize: (state) => ({
        userPreferences: state.userPreferences,
        // 不持久化患者和处方向导状态，这些应该在会话期间保持
      })
    }
  )
);

export default useAppStore;