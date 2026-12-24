export interface ISettings {
  toggleIsSettingsOpen: (value?: boolean) => void;
  initialTab?: number;
}

export interface IHelp {
  toggleIsHelpOpen: (value?: boolean) => void;
}
