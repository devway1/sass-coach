export type UserRole = 'client' | 'coach' | 'admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface ClientProfile {
  id: string;
  user_id: string;
  age: number;
  gender: 'male' | 'female';
  country: string;
  city: string;
  current_weight: number;
  target_weight: number;
  height: number;
  body_fat_percentage?: number;
  goal: 'muscle_gain' | 'fat_loss' | 'body_recomposition' | 'fitness' | 'competition';
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  subscription_status: 'active' | 'inactive' | 'pending';
  subscription_package?: string;
  coach_id?: string;
  start_date?: string;
  created_at: string;
}

export interface CoachProfile {
  id: string;
  user_id: string;
  bio: string;
  specializations: string[];
  certifications: string[];
  experience_years: number;
  clients_count: number;
  rating: number;
  is_accepting_clients: boolean;
  created_at: string;
}

export interface NutritionPlan {
  id: string;
  client_id: string;
  coach_id: string;
  title: string;
  description?: string;
  total_calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  meals: Meal[];
  is_active: boolean;
  start_date: string;
  end_date?: string;
  created_at: string;
}

export interface Meal {
  id: string;
  plan_id: string;
  name: string;
  time: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  foods: Food[];
  alternatives?: Food[];
}

export interface Food {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
}

export interface WorkoutPlan {
  id: string;
  client_id: string;
  coach_id: string;
  title: string;
  description?: string;
  days_per_week: number;
  weeks: WorkoutWeek[];
  is_active: boolean;
  start_date: string;
  end_date?: string;
  created_at: string;
}

export interface WorkoutWeek {
  week_number: number;
  days: WorkoutDay[];
}

export interface WorkoutDay {
  id: string;
  plan_id: string;
  day_name: string;
  day_number: number;
  focus: string;
  exercises: Exercise[];
}

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  rest_seconds: number;
  notes?: string;
  video_url?: string;
  image_url?: string;
  muscle_groups: string[];
}

export interface WeeklyCheckIn {
  id: string;
  client_id: string;
  coach_id: string;
  week_number: number;
  weight: number;
  measurements?: {
    chest?: number;
    waist?: number;
    hips?: number;
    arm?: number;
    thigh?: number;
  };
  front_photo?: string;
  side_photo?: string;
  back_photo?: string;
  notes?: string;
  coach_feedback?: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  type: 'text' | 'image' | 'file';
  file_url?: string;
  is_read: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  client_id: string;
  coach_id: string;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
}

export interface Package {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  duration_months: number;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
}

export interface Payment {
  id: string;
  client_id: string;
  package_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_method: string;
  created_at: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  cover_image?: string;
  author_id: string;
  is_published: boolean;
  published_at?: string;
  views: number;
  created_at: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: 'streak' | 'weight' | 'workout' | 'nutrition' | 'milestone';
  condition_value: number;
  points: number;
}

export interface ClientAchievement {
  id: string;
  client_id: string;
  achievement_id: string;
  earned_at: string;
  achievement: Achievement;
}

export interface ClientStats {
  total_clients: number;
  active_clients: number;
  inactive_clients: number;
  total_revenue: number;
  monthly_revenue: number;
  average_progress: number;
  new_clients_this_month: number;
}

export interface ProgressPhoto {
  id: string;
  client_id: string;
  type: 'front' | 'side' | 'back';
  url: string;
  weight: number;
  body_fat?: number;
  notes?: string;
  date: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  is_read: boolean;
  action_url?: string;
  created_at: string;
}

export interface SuccessStory {
  id: string;
  client_id: string;
  client_name: string;
  before_photo: string;
  after_photo: string;
  before_weight: number;
  after_weight: number;
  before_body_fat?: number;
  after_body_fat?: number;
  duration_weeks: number;
  story: string;
  goal: string;
  is_featured: boolean;
  created_at: string;
}

export interface CalorieCalculation {
  age: number;
  weight: number;
  height: number;
  gender: 'male' | 'female';
  activity_level: string;
  bmr: number;
  tdee: number;
  cutting_calories: number;
  bulking_calories: number;
  maintenance_calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
}
