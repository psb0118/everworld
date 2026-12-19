export interface ConfirmationCopy {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}

const cancelLabel = "취소";

export function getNewGameConfirmation(): ConfirmationCopy {
  return {
    title: "새 게임을 시작할까요?",
    message: "저장된 경영 기록이 지워지고 시작 화면으로 돌아가요.",
    confirmLabel: "새 게임 시작",
    cancelLabel,
  };
}

export function getMenuRemovalConfirmation(name: string): ConfirmationCopy {
  return {
    title: `"${name}" 메뉴를 삭제할까요?`,
    message: "삭제한 메뉴는 되돌릴 수 없어요.",
    confirmLabel: "메뉴 삭제",
    cancelLabel,
  };
}

export function getManagerDismissalConfirmation(name: string): ConfirmationCopy {
  return {
    title: `${name} 매니저를 해고할까요?`,
    message: "매니저를 해고하면 자동 운영이 꺼지고 하루 급여를 아낄 수 있어요.",
    confirmLabel: "매니저 해고",
    cancelLabel,
  };
}

export function getStaffDismissalConfirmation(name: string, dailyWage: string): ConfirmationCopy {
  return {
    title: `${name}님을 해고할까요?`,
    message: `하루 급여 ${dailyWage}을 아낄 수 있고, 해고한 직원은 되돌릴 수 없어요.`,
    confirmLabel: "직원 해고",
    cancelLabel,
  };
}

export function getFranchiseTerminationConfirmation(name: string): ConfirmationCopy {
  return {
    title: `${name} 계약을 해지할까요?`,
    message: "계약을 해지하면 남은 가맹비와 로열티 수익을 받을 수 없어요.",
    confirmLabel: "계약 해지",
    cancelLabel,
  };
}
