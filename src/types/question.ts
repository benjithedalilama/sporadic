export type InputType =
  | 'single_select'
  | 'multi_select'
  | 'boolean'
  | 'color_picker'
  | 'range_slider';

export interface QuestionOption {
  id: string;
  label: string;
  value: string;
  illustration?: string; // path to illustration asset
}

export interface ColorSwatch {
  hex: string;
  label: string;
}

export interface SkipCondition {
  question_id: string;
  answer_value: string | string[];
  operator: 'equals' | 'not_equals' | 'includes';
}

export interface Question {
  id: string;
  prompt: string;
  help_text: string;
  input_type: InputType;
  options?: QuestionOption[];
  color_swatches?: ColorSwatch[];
  range_min?: number;
  range_max?: number;
  range_unit?: string;
  trait_path: string; // dot-notation into ObservableTraits
  skip_conditions?: SkipCondition[];
  safety_note?: string;
  required: boolean;
}
