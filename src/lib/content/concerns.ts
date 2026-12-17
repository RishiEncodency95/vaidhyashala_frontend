export interface ConcernItem {
  label: string;
  icon?: string;
  iconImage: string;
  iconWidth?: number;
  iconHeight?: number;
  link: string;
}

export const defaultConcernItems: ConcernItem[] = [
  ["Digestive Health", "digestive"],
  ["Joint & Mobility", "joint"],
  ["Skin & Hair", "skin-hair"],
  ["Women's Health", "womens-health"],
  ["Respiratory Concerns", "respiratory"],
  ["Stress & Sleep", "stress-sleep"],
].map(([label, icon]) => ({ label, icon, iconImage: "", link: "" }));
