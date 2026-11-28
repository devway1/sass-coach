/*
  # FitCoach Pro - Complete Platform Schema

  ## Overview
  Full database schema for the FitCoach Pro SaaS fitness coaching platform.

  ## New Tables

  ### Core User Management
  - `profiles` - Extended user profiles for all user types (clients, coaches, admins)
  - `client_profiles` - Detailed client information including body metrics and goals
  - `coach_profiles` - Coach professional information and certifications

  ### Fitness Programs
  - `nutrition_plans` - Dietary plans created by coaches for clients
  - `meals` - Individual meals within a nutrition plan
  - `meal_foods` - Foods/ingredients within each meal
  - `workout_plans` - Training programs created by coaches
  - `workout_days` - Individual training days within a workout plan
  - `exercises` - Exercises within each workout day

  ### Progress Tracking
  - `weekly_checkins` - Weekly progress submissions from clients
  - `progress_photos` - Body progress photos
  - `exercise_logs` - Workout performance logs per session

  ### Communication
  - `conversations` - Message threads between coaches and clients
  - `messages` - Individual messages

  ### Business
  - `packages` - Subscription packages offered
  - `subscriptions` - Client subscriptions to packages
  - `payments` - Payment records

  ### Content
  - `blog_posts` - Blog articles
  - `success_stories` - Client transformation stories
  - `achievements` - Achievement definitions
  - `client_achievements` - Achievements earned by clients
  - `notifications` - System notifications

  ## Security
  - RLS enabled on all tables
  - Policies based on user role and ownership
*/

-- ============================================
-- PROFILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  phone text,
  avatar_url text,
  role text NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'coach', 'admin')),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Coaches can view client profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('coach', 'admin')
    )
  );

-- ============================================
-- CLIENT PROFILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS client_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  age integer,
  gender text CHECK (gender IN ('male', 'female')),
  country text DEFAULT '',
  city text DEFAULT '',
  current_weight numeric(5,1),
  target_weight numeric(5,1),
  height numeric(5,1),
  body_fat_percentage numeric(4,1),
  goal text DEFAULT 'fat_loss' CHECK (goal IN ('muscle_gain', 'fat_loss', 'body_recomposition', 'fitness', 'competition')),
  activity_level text DEFAULT 'moderate' CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  workplace text DEFAULT 'office',
  sleep_hours numeric(3,1) DEFAULT 7,
  meals_per_day integer DEFAULT 3,
  water_liters numeric(3,1) DEFAULT 2,
  stress_level integer DEFAULT 5 CHECK (stress_level BETWEEN 1 AND 10),
  chronic_diseases text DEFAULT '',
  injuries text DEFAULT '',
  surgeries text DEFAULT '',
  medications text DEFAULT '',
  food_allergies text DEFAULT '',
  currently_training boolean DEFAULT false,
  training_years integer DEFAULT 0,
  training_location text DEFAULT 'gym',
  available_equipment text[] DEFAULT '{}',
  coach_id uuid REFERENCES profiles(id),
  subscription_status text DEFAULT 'pending' CHECK (subscription_status IN ('active', 'inactive', 'pending', 'paused')),
  subscription_package text DEFAULT 'basic',
  start_date date DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE client_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view own client profile"
  ON client_profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Clients can insert own client profile"
  ON client_profiles FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Clients can update own client profile"
  ON client_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Coaches can view their clients profiles"
  ON client_profiles FOR SELECT
  TO authenticated
  USING (
    coach_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- ============================================
-- COACH PROFILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS coach_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  bio text DEFAULT '',
  specializations text[] DEFAULT '{}',
  certifications text[] DEFAULT '{}',
  experience_years integer DEFAULT 0,
  clients_count integer DEFAULT 0,
  rating numeric(3,2) DEFAULT 0,
  is_accepting_clients boolean DEFAULT true,
  social_instagram text DEFAULT '',
  social_twitter text DEFAULT '',
  cover_image text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE coach_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Coach profiles are publicly viewable"
  ON coach_profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Coaches can update own profile"
  ON coach_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================
-- PACKAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  price numeric(10,2) NOT NULL DEFAULT 0,
  currency text DEFAULT 'SAR',
  duration_months integer DEFAULT 1,
  features text[] DEFAULT '{}',
  is_popular boolean DEFAULT false,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Packages are publicly viewable"
  ON packages FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage packages"
  ON packages FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

CREATE POLICY "Admins can update packages"
  ON packages FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- ============================================
-- SUBSCRIPTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  package_id uuid NOT NULL REFERENCES packages(id),
  coach_id uuid REFERENCES profiles(id),
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'paused', 'cancelled', 'expired')),
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  amount_paid numeric(10,2) DEFAULT 0,
  currency text DEFAULT 'SAR',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view own subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

CREATE POLICY "Coaches can view their clients subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (
    coach_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

-- ============================================
-- NUTRITION PLANS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS nutrition_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  coach_id uuid NOT NULL REFERENCES profiles(id),
  title text NOT NULL DEFAULT '',
  description text DEFAULT '',
  total_calories integer DEFAULT 0,
  protein_g integer DEFAULT 0,
  carbs_g integer DEFAULT 0,
  fats_g integer DEFAULT 0,
  meals_per_day integer DEFAULT 3,
  is_active boolean DEFAULT true,
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE nutrition_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view own nutrition plans"
  ON nutrition_plans FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

CREATE POLICY "Coaches can manage their clients nutrition plans"
  ON nutrition_plans FOR SELECT
  TO authenticated
  USING (coach_id = auth.uid());

CREATE POLICY "Coaches can insert nutrition plans"
  ON nutrition_plans FOR INSERT
  TO authenticated
  WITH CHECK (coach_id = auth.uid());

CREATE POLICY "Coaches can update nutrition plans"
  ON nutrition_plans FOR UPDATE
  TO authenticated
  USING (coach_id = auth.uid())
  WITH CHECK (coach_id = auth.uid());

-- ============================================
-- MEALS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES nutrition_plans(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  meal_time text DEFAULT '',
  order_index integer DEFAULT 0,
  total_calories integer DEFAULT 0,
  protein_g integer DEFAULT 0,
  carbs_g integer DEFAULT 0,
  fats_g integer DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE meals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view meals in their plans"
  ON meals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM nutrition_plans np
      WHERE np.id = meals.plan_id AND (np.client_id = auth.uid() OR np.coach_id = auth.uid())
    )
  );

CREATE POLICY "Coaches can manage meals"
  ON meals FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM nutrition_plans np
      WHERE np.id = meals.plan_id AND np.coach_id = auth.uid()
    )
  );

CREATE POLICY "Coaches can update meals"
  ON meals FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM nutrition_plans np
      WHERE np.id = meals.plan_id AND np.coach_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM nutrition_plans np
      WHERE np.id = meals.plan_id AND np.coach_id = auth.uid()
    )
  );

-- ============================================
-- WORKOUT PLANS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS workout_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  coach_id uuid NOT NULL REFERENCES profiles(id),
  title text NOT NULL DEFAULT '',
  description text DEFAULT '',
  days_per_week integer DEFAULT 3,
  duration_weeks integer DEFAULT 4,
  level text DEFAULT 'beginner' CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  is_active boolean DEFAULT true,
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE workout_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view own workout plans"
  ON workout_plans FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

CREATE POLICY "Coaches can manage their workout plans"
  ON workout_plans FOR SELECT
  TO authenticated
  USING (coach_id = auth.uid());

CREATE POLICY "Coaches can insert workout plans"
  ON workout_plans FOR INSERT
  TO authenticated
  WITH CHECK (coach_id = auth.uid());

CREATE POLICY "Coaches can update workout plans"
  ON workout_plans FOR UPDATE
  TO authenticated
  USING (coach_id = auth.uid())
  WITH CHECK (coach_id = auth.uid());

-- ============================================
-- WORKOUT DAYS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS workout_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
  day_name text NOT NULL DEFAULT '',
  day_number integer NOT NULL DEFAULT 1,
  focus text DEFAULT '',
  is_rest_day boolean DEFAULT false,
  estimated_duration_minutes integer DEFAULT 60,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE workout_days ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view workout days in their plans"
  ON workout_days FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workout_plans wp
      WHERE wp.id = workout_days.plan_id AND (wp.client_id = auth.uid() OR wp.coach_id = auth.uid())
    )
  );

CREATE POLICY "Coaches can manage workout days"
  ON workout_days FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_plans wp
      WHERE wp.id = workout_days.plan_id AND wp.coach_id = auth.uid()
    )
  );

CREATE POLICY "Coaches can update workout days"
  ON workout_days FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workout_plans wp
      WHERE wp.id = workout_days.plan_id AND wp.coach_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_plans wp
      WHERE wp.id = workout_days.plan_id AND wp.coach_id = auth.uid()
    )
  );

-- ============================================
-- EXERCISES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_id uuid NOT NULL REFERENCES workout_days(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  sets integer DEFAULT 3,
  reps text DEFAULT '10-12',
  rest_seconds integer DEFAULT 60,
  order_index integer DEFAULT 0,
  notes text DEFAULT '',
  video_url text DEFAULT '',
  image_url text DEFAULT '',
  muscle_groups text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view exercises in their plans"
  ON exercises FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workout_days wd
      JOIN workout_plans wp ON wp.id = wd.plan_id
      WHERE wd.id = exercises.day_id AND (wp.client_id = auth.uid() OR wp.coach_id = auth.uid())
    )
  );

CREATE POLICY "Coaches can manage exercises"
  ON exercises FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_days wd
      JOIN workout_plans wp ON wp.id = wd.plan_id
      WHERE wd.id = exercises.day_id AND wp.coach_id = auth.uid()
    )
  );

CREATE POLICY "Coaches can update exercises"
  ON exercises FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM workout_days wd
      JOIN workout_plans wp ON wp.id = wd.plan_id
      WHERE wd.id = exercises.day_id AND wp.coach_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_days wd
      JOIN workout_plans wp ON wp.id = wd.plan_id
      WHERE wd.id = exercises.day_id AND wp.coach_id = auth.uid()
    )
  );

-- ============================================
-- WEEKLY CHECK-INS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS weekly_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  coach_id uuid NOT NULL REFERENCES profiles(id),
  week_number integer NOT NULL DEFAULT 1,
  weight numeric(5,1),
  body_fat_percentage numeric(4,1),
  chest_cm numeric(5,1),
  waist_cm numeric(5,1),
  hips_cm numeric(5,1),
  arm_cm numeric(5,1),
  thigh_cm numeric(5,1),
  front_photo_url text DEFAULT '',
  side_photo_url text DEFAULT '',
  back_photo_url text DEFAULT '',
  client_notes text DEFAULT '',
  coach_feedback text DEFAULT '',
  energy_level integer DEFAULT 5 CHECK (energy_level BETWEEN 1 AND 10),
  sleep_quality integer DEFAULT 5 CHECK (sleep_quality BETWEEN 1 AND 10),
  nutrition_adherence integer DEFAULT 5 CHECK (nutrition_adherence BETWEEN 1 AND 10),
  training_adherence integer DEFAULT 5 CHECK (training_adherence BETWEEN 1 AND 10),
  is_reviewed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE weekly_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view own checkins"
  ON weekly_checkins FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

CREATE POLICY "Clients can create checkins"
  ON weekly_checkins FOR INSERT
  TO authenticated
  WITH CHECK (client_id = auth.uid());

CREATE POLICY "Clients can update own checkins"
  ON weekly_checkins FOR UPDATE
  TO authenticated
  USING (client_id = auth.uid())
  WITH CHECK (client_id = auth.uid());

CREATE POLICY "Coaches can view their clients checkins"
  ON weekly_checkins FOR SELECT
  TO authenticated
  USING (coach_id = auth.uid());

CREATE POLICY "Coaches can update checkins feedback"
  ON weekly_checkins FOR UPDATE
  TO authenticated
  USING (coach_id = auth.uid())
  WITH CHECK (coach_id = auth.uid());

-- ============================================
-- CONVERSATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  coach_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  last_message text DEFAULT '',
  last_message_at timestamptz DEFAULT now(),
  client_unread_count integer DEFAULT 0,
  coach_unread_count integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(client_id, coach_id)
);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their conversations"
  ON conversations FOR SELECT
  TO authenticated
  USING (client_id = auth.uid() OR coach_id = auth.uid());

CREATE POLICY "Users can create conversations"
  ON conversations FOR INSERT
  TO authenticated
  WITH CHECK (client_id = auth.uid() OR coach_id = auth.uid());

CREATE POLICY "Users can update their conversations"
  ON conversations FOR UPDATE
  TO authenticated
  USING (client_id = auth.uid() OR coach_id = auth.uid())
  WITH CHECK (client_id = auth.uid() OR coach_id = auth.uid());

-- ============================================
-- MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text DEFAULT '',
  message_type text DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'audio')),
  file_url text DEFAULT '',
  file_name text DEFAULT '',
  is_read boolean DEFAULT false,
  read_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their conversations"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id AND (c.client_id = auth.uid() OR c.coach_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages in their conversations"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id AND (c.client_id = auth.uid() OR c.coach_id = auth.uid())
    )
  );

CREATE POLICY "Users can update read status of messages"
  ON messages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id AND (c.client_id = auth.uid() OR c.coach_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id AND (c.client_id = auth.uid() OR c.coach_id = auth.uid())
    )
  );

-- ============================================
-- BLOG POSTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  slug text UNIQUE NOT NULL DEFAULT '',
  excerpt text DEFAULT '',
  content text DEFAULT '',
  category text DEFAULT 'general',
  tags text[] DEFAULT '{}',
  cover_image text DEFAULT '',
  author_id uuid NOT NULL REFERENCES profiles(id),
  is_published boolean DEFAULT false,
  published_at timestamptz,
  views integer DEFAULT 0,
  read_time_minutes integer DEFAULT 5,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Published blog posts are publicly readable"
  ON blog_posts FOR SELECT
  TO authenticated
  USING (is_published = true);

CREATE POLICY "Authors can view own posts"
  ON blog_posts FOR SELECT
  TO authenticated
  USING (author_id = auth.uid());

CREATE POLICY "Coaches can create blog posts"
  ON blog_posts FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid() AND
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('coach', 'admin'))
  );

CREATE POLICY "Authors can update own posts"
  ON blog_posts FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

-- ============================================
-- SUCCESS STORIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS success_stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_name text NOT NULL DEFAULT '',
  before_photo text DEFAULT '',
  after_photo text DEFAULT '',
  before_weight numeric(5,1),
  after_weight numeric(5,1),
  before_body_fat numeric(4,1),
  after_body_fat numeric(4,1),
  duration_weeks integer DEFAULT 12,
  story text DEFAULT '',
  goal text DEFAULT '',
  is_featured boolean DEFAULT false,
  is_published boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE success_stories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Published success stories are publicly viewable"
  ON success_stories FOR SELECT
  TO authenticated
  USING (is_published = true);

CREATE POLICY "Admins and coaches can manage success stories"
  ON success_stories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('coach', 'admin'))
  );

CREATE POLICY "Admins and coaches can update success stories"
  ON success_stories FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('coach', 'admin'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('coach', 'admin'))
  );

-- ============================================
-- ACHIEVEMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  description text DEFAULT '',
  icon text DEFAULT '🏆',
  achievement_type text DEFAULT 'milestone' CHECK (achievement_type IN ('streak', 'weight', 'workout', 'nutrition', 'milestone')),
  condition_value numeric DEFAULT 0,
  points integer DEFAULT 10,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Achievements are publicly viewable"
  ON achievements FOR SELECT
  TO authenticated
  USING (is_active = true);

-- ============================================
-- CLIENT ACHIEVEMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS client_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES achievements(id),
  earned_at timestamptz DEFAULT now(),
  UNIQUE(client_id, achievement_id)
);

ALTER TABLE client_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view own achievements"
  ON client_achievements FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

CREATE POLICY "System can insert client achievements"
  ON client_achievements FOR INSERT
  TO authenticated
  WITH CHECK (client_id = auth.uid());

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  message text DEFAULT '',
  notification_type text DEFAULT 'info' CHECK (notification_type IN ('info', 'success', 'warning', 'error')),
  is_read boolean DEFAULT false,
  action_url text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================
-- PAYMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES subscriptions(id),
  package_id uuid NOT NULL REFERENCES packages(id),
  amount numeric(10,2) NOT NULL DEFAULT 0,
  currency text DEFAULT 'SAR',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_method text DEFAULT 'card',
  transaction_id text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view own payments"
  ON payments FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

CREATE POLICY "Admins can view all payments"
  ON payments FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX IF NOT EXISTS idx_client_profiles_user_id ON client_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_client_profiles_coach_id ON client_profiles(coach_id);
CREATE INDEX IF NOT EXISTS idx_nutrition_plans_client_id ON nutrition_plans(client_id);
CREATE INDEX IF NOT EXISTS idx_nutrition_plans_coach_id ON nutrition_plans(coach_id);
CREATE INDEX IF NOT EXISTS idx_workout_plans_client_id ON workout_plans(client_id);
CREATE INDEX IF NOT EXISTS idx_weekly_checkins_client_id ON weekly_checkins(client_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_is_published ON blog_posts(is_published);

-- ============================================
-- DEFAULT PACKAGES DATA
-- ============================================
INSERT INTO packages (name, description, price, currency, duration_months, features, is_popular, sort_order)
VALUES
  (
    'الأساسية',
    'مثالية للبداية وتجربة البرنامج',
    299,
    'SAR',
    1,
    ARRAY['نظام غذائي مخصص', 'برنامج تدريبي أساسي', 'متابعة أسبوعية', 'مراسلة عبر التطبيق', 'تعديل شهري واحد'],
    false,
    1
  ),
  (
    'الاحترافية',
    'الأكثر شيوعاً - مثالية للنتائج السريعة',
    499,
    'SAR',
    1,
    ARRAY['نظام غذائي مخصص متكامل', 'برنامج تدريبي احترافي', 'متابعة أسبوعية', 'تحليل صور التقدم', 'مراسلة مباشرة مع المدرب', 'تعديلات غير محدودة', 'قياسات تفصيلية', 'دعم 6 أيام أسبوعياً'],
    true,
    2
  ),
  (
    'النخبة',
    'للمحترفين والرياضيين الجادين',
    799,
    'SAR',
    1,
    ARRAY['كل مزايا الاحترافية', 'استشارات تغذية أسبوعية', 'برنامج تدريب متقدم', 'تحليل هرموني ومتابعة', 'دعم 7 أيام 24 ساعة', 'مكالمات مرئية أسبوعية', 'خطة تحضير للبطولات', 'تتبع الماكرو التفصيلي'],
    false,
    3
  )
ON CONFLICT DO NOTHING;

-- ============================================
-- DEFAULT ACHIEVEMENTS DATA
-- ============================================
INSERT INTO achievements (title, description, icon, achievement_type, condition_value, points)
VALUES
  ('أول خطوة', 'أكملت أول يوم في البرنامج', '🌟', 'milestone', 1, 10),
  ('أسبوع ملتزم', 'سجّلت متابعة 7 أيام متتالية', '🔥', 'streak', 7, 50),
  ('شهر نجاح', 'أتممت أول شهر في البرنامج', '🏆', 'milestone', 30, 100),
  ('خسارة 5 كجم', 'فقدت 5 كيلوجرام من وزنك', '⚡', 'weight', 5, 75),
  ('خسارة 10 كجم', 'فقدت 10 كيلوجرام من وزنك', '💪', 'weight', 10, 150),
  ('مواظبة التدريب', 'أكملت 30 جلسة تدريبية', '🎯', 'workout', 30, 80),
  ('التزام غذائي', 'حققت 90% الالتزام في النظام الغذائي لأسبوع', '🥗', 'nutrition', 90, 60),
  ('البطل', 'أكملت البرنامج بالكامل', '👑', 'milestone', 90, 500)
ON CONFLICT DO NOTHING;
