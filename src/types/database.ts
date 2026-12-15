
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "assessment_items": {
                  Row: {
                    "answer": NonNullable<Json>,"audio": string | null,"explanation_vi": string | null,"id": string,"kind": string,"language": Database["public"]['Enums']["language_code"],"level": number,"options": NonNullable<Json>,"passage": string | null,"point": string | null,"prompt": string,"rating": number,"responses": number,"skill": string,"source": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": NonNullable<Json>,"audio"?: string | null,"explanation_vi"?: string | null,"id": string,"kind": string,"language": Database["public"]['Enums']["language_code"],"level": number,"options": NonNullable<Json>,"passage"?: string | null,"point"?: string | null,"prompt": string,"rating": number,"responses"?: number,"skill": string,"source"?: string,"status"?: string
                  }
                  Update: {
                    "answer"?: NonNullable<Json>,"audio"?: string | null,"explanation_vi"?: string | null,"id"?: string,"kind"?: string,"language"?: Database["public"]['Enums']["language_code"],"level"?: number,"options"?: NonNullable<Json>,"passage"?: string | null,"point"?: string | null,"prompt"?: string,"rating"?: number,"responses"?: number,"skill"?: string,"source"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessment_items_point_fkey"
      columns: ["point"]
isOneToOne: false
      referencedRelation: "grammar_points"
      referencedColumns: ["code"]
    }
                  ]
                },"assessment_responses": {
                  Row: {
                    "assessment_id": string,"correct": boolean,"created_at": string,"duration_ms": number | null,"id": string,"item_id": string,"item_rating": number,"rating_after": number,"rating_before": number,"response": NonNullable<Json>,"skill": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment_id": string,"correct": boolean,"created_at"?: string,"duration_ms"?: number | null,"id"?: string,"item_id": string,"item_rating": number,"rating_after": number,"rating_before": number,"response": NonNullable<Json>,"skill": string,"user_id": string
                  }
                  Update: {
                    "assessment_id"?: string,"correct"?: boolean,"created_at"?: string,"duration_ms"?: number | null,"id"?: string,"item_id"?: string,"item_rating"?: number,"rating_after"?: number,"rating_before"?: number,"response"?: NonNullable<Json>,"skill"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessment_responses_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessment_responses_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "assessment_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessment_responses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"assessments": {
                  Row: {
                    "finished_at": string | null,"id": string,"kind": string,"language": Database["public"]['Enums']["language_code"],"result": Json | null,"started_at": string,"total": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "finished_at"?: string | null,"id"?: string,"kind": string,"language": Database["public"]['Enums']["language_code"],"result"?: Json | null,"started_at"?: string,"total": number,"user_id"?: string
                  }
                  Update: {
                    "finished_at"?: string | null,"id"?: string,"kind"?: string,"language"?: Database["public"]['Enums']["language_code"],"result"?: Json | null,"started_at"?: string,"total"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_plans": {
                  Row: {
                    "created_at": string,"day": string,"items": NonNullable<Json>,"notes": NonNullable<Json>,"rest_day": boolean,"status": NonNullable<Json>,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"items": NonNullable<Json>,"notes"?: NonNullable<Json>,"rest_day"?: boolean,"status"?: NonNullable<Json>,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"items"?: NonNullable<Json>,"notes"?: NonNullable<Json>,"rest_day"?: boolean,"status"?: NonNullable<Json>,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_plans_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"dictation_attempts": {
                  Row: {
                    "accuracy": number,"answer_revealed": boolean,"created_at": string,"duration_ms": number | null,"error_summary": NonNullable<Json>,"hints_used": number,"id": string,"is_correct": boolean,"sentence_id": string,"session_id": string | null,"skipped": boolean,"user_id": string,"user_input": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accuracy": number,"answer_revealed"?: boolean,"created_at"?: string,"duration_ms"?: number | null,"error_summary"?: NonNullable<Json>,"hints_used"?: number,"id"?: string,"is_correct": boolean,"sentence_id": string,"session_id"?: string | null,"skipped"?: boolean,"user_id"?: string,"user_input": string
                  }
                  Update: {
                    "accuracy"?: number,"answer_revealed"?: boolean,"created_at"?: string,"duration_ms"?: number | null,"error_summary"?: NonNullable<Json>,"hints_used"?: number,"id"?: string,"is_correct"?: boolean,"sentence_id"?: string,"session_id"?: string | null,"skipped"?: boolean,"user_id"?: string,"user_input"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dictation_attempts_segment_id_fkey"
      columns: ["sentence_id"]
isOneToOne: false
      referencedRelation: "lesson_sentences"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dictation_attempts_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "study_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dictation_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"dictionary_entries": {
                  Row: {
                    "created_at": string,"example": string | null,"example_vi": string | null,"id": string,"language": Database["public"]['Enums']["language_code"],"meaning_vi": string,"part_of_speech": string | null,"reading": string | null,"term": string,"term_normalized": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"example"?: string | null,"example_vi"?: string | null,"id"?: string,"language": Database["public"]['Enums']["language_code"],"meaning_vi": string,"part_of_speech"?: string | null,"reading"?: string | null,"term": string,"term_normalized"?: never
                  }
                  Update: {
                    "created_at"?: string,"example"?: string | null,"example_vi"?: string | null,"id"?: string,"language"?: Database["public"]['Enums']["language_code"],"meaning_vi"?: string,"part_of_speech"?: string | null,"reading"?: string | null,"term"?: string,"term_normalized"?: never
                  }
                  Relationships: [
                    
                  ]
                },"favorites": {
                  Row: {
                    "created_at": string,"lesson_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"lesson_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"lesson_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorites_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favorites_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lesson_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favorites_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"grammar_points": {
                  Row: {
                    "code": string,"explanation_vi": string,"language": Database["public"]['Enums']["language_code"],"level": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"explanation_vi": string,"language": Database["public"]['Enums']["language_code"],"level": number,"name": string
                  }
                  Update: {
                    "code"?: string,"explanation_vi"?: string,"language"?: Database["public"]['Enums']["language_code"],"level"?: number,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"hsk_cards": {
                  Row: {
                    "created_at": string,"due_at": string,"ease_factor": number,"interval_days": number,"lapses": number,"last_reviewed_at": string | null,"learned_on": string,"repetitions": number,"source": string,"status": string,"user_id": string,"word_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"due_at"?: string,"ease_factor"?: number,"interval_days"?: number,"lapses"?: number,"last_reviewed_at"?: string | null,"learned_on": string,"repetitions"?: number,"source"?: string,"status"?: string,"user_id"?: string,"word_id": string
                  }
                  Update: {
                    "created_at"?: string,"due_at"?: string,"ease_factor"?: number,"interval_days"?: number,"lapses"?: number,"last_reviewed_at"?: string | null,"learned_on"?: string,"repetitions"?: number,"source"?: string,"status"?: string,"user_id"?: string,"word_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hsk_cards_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hsk_review_inputs": {
                  Row: {
                    "correct": boolean,"input": string,"last_typed_at": string | null,"typing_level": number,"typing_streak": number,"updated_at": string,"user_id": string,"word_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "correct"?: boolean,"input"?: string,"last_typed_at"?: string | null,"typing_level"?: number,"typing_streak"?: number,"updated_at"?: string,"user_id"?: string,"word_id": string
                  }
                  Update: {
                    "correct"?: boolean,"input"?: string,"last_typed_at"?: string | null,"typing_level"?: number,"typing_streak"?: number,"updated_at"?: string,"user_id"?: string,"word_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hsk_review_inputs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hsk_settings": {
                  Row: {
                    "bonus": number,"bonus_day": string | null,"daily_new": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bonus"?: number,"bonus_day"?: string | null,"daily_new"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "bonus"?: number,"bonus_day"?: string | null,"daily_new"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hsk_settings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hskk_answers": {
                  Row: {
                    "content": string,"created_at": string,"id": string,"prompt_id": string,"user_id": string,"write_seconds": number
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"id"?: string,"prompt_id": string,"user_id"?: string,"write_seconds": number
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"id"?: string,"prompt_id"?: string,"user_id"?: string,"write_seconds"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "hskk_answers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hsk_words": {
                  Row: {
                    "level_v2": number | null,"level_v3": number | null,"meaning_en": string | null,"pinyin": string,"word": string
                  }
                  ComputedFields: never
                  Insert: {
                    "level_v2"?: number | null,"level_v3"?: number | null,"meaning_en"?: string | null,"pinyin": string,"word": string
                  }
                  Update: {
                    "level_v2"?: number | null,"level_v3"?: number | null,"meaning_en"?: string | null,"pinyin"?: string,"word"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ko_cards": {
                  Row: {
                    "created_at": string,"due_at": string,"ease_factor": number,"interval_days": number,"lapses": number,"last_reviewed_at": string | null,"learned_on": string,"repetitions": number,"source": string,"status": string,"user_id": string,"word_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"due_at"?: string,"ease_factor"?: number,"interval_days"?: number,"lapses"?: number,"last_reviewed_at"?: string | null,"learned_on": string,"repetitions"?: number,"source"?: string,"status"?: string,"user_id"?: string,"word_id": string
                  }
                  Update: {
                    "created_at"?: string,"due_at"?: string,"ease_factor"?: number,"interval_days"?: number,"lapses"?: number,"last_reviewed_at"?: string | null,"learned_on"?: string,"repetitions"?: number,"source"?: string,"status"?: string,"user_id"?: string,"word_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ko_cards_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"progress_sync": {
                  Row: {
                    "key": string,"updated_at": string,"user_id": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"user_id"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"user_id"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "progress_sync_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ko_lesson_parts": {
                  Row: {
                    "done_at": string,"lesson": number,"part": string,"score": number,"total": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done_at"?: string,"lesson": number,"part": string,"score"?: number,"total"?: number,"user_id"?: string
                  }
                  Update: {
                    "done_at"?: string,"lesson"?: number,"part"?: string,"score"?: number,"total"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ko_lesson_parts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ielts_attempts": {
                  Row: {
                    "answers": NonNullable<Json>,"band": number | null,"correct": number,"created_at": string,"duration_seconds": number | null,"id": string,"mode": string,"parts": (string)[],"results": NonNullable<Json>,"skill": string,"test_id": string,"total": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: NonNullable<Json>,"band"?: number | null,"correct": number,"created_at"?: string,"duration_seconds"?: number | null,"id"?: string,"mode"?: string,"parts": (string)[],"results"?: NonNullable<Json>,"skill": string,"test_id": string,"total": number,"user_id"?: string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"band"?: number | null,"correct"?: number,"created_at"?: string,"duration_seconds"?: number | null,"id"?: string,"mode"?: string,"parts"?: (string)[],"results"?: NonNullable<Json>,"skill"?: string,"test_id"?: string,"total"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ielts_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"learner_profiles": {
                  Row: {
                    "habit_analysis": boolean,"interests": (string)[],"onboarded_at": string | null,"preferred_time": string | null,"study_days": (number)[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "habit_analysis"?: boolean,"interests"?: (string)[],"onboarded_at"?: string | null,"preferred_time"?: string | null,"study_days"?: (number)[],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "habit_analysis"?: boolean,"interests"?: (string)[],"onboarded_at"?: string | null,"preferred_time"?: string | null,"study_days"?: (number)[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "learner_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"learning_goals": {
                  Row: {
                    "created_at": string,"current_level": string,"exam": string,"exam_date": string | null,"focus_skills": (string)[],"id": string,"language": Database["public"]['Enums']["language_code"],"target_level": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"current_level": string,"exam": string,"exam_date"?: string | null,"focus_skills"?: (string)[],"id"?: string,"language": Database["public"]['Enums']["language_code"],"target_level": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"current_level"?: string,"exam"?: string,"exam_date"?: string | null,"focus_skills"?: (string)[],"id"?: string,"language"?: Database["public"]['Enums']["language_code"],"target_level"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "learning_goals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"learning_progress": {
                  Row: {
                    "completed_at": string | null,"last_sentence_position": number,"last_studied_at": string,"lesson_id": string,"started_at": string,"status": Database["public"]['Enums']["progress_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"last_sentence_position"?: number,"last_studied_at"?: string,"lesson_id": string,"started_at"?: string,"status"?: Database["public"]['Enums']["progress_status"],"user_id"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"last_sentence_position"?: number,"last_studied_at"?: string,"lesson_id"?: string,"started_at"?: string,"status"?: Database["public"]['Enums']["progress_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "learning_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "learning_progress_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lesson_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "learning_progress_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_sentences": {
                  Row: {
                    "created_at": string,"difficulty": number | null,"id": string,"lesson_id": string,"pinyin": string | null,"position": number,"text": string,"translation_vi": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"difficulty"?: number | null,"id"?: string,"lesson_id": string,"pinyin"?: string | null,"position": number,"text": string,"translation_vi"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"difficulty"?: number | null,"id"?: string,"lesson_id"?: string,"pinyin"?: string | null,"position"?: number,"text"?: string,"translation_vi"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "video_segments_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lesson_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "video_segments_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lessons": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"difficulty": number,"hsk_level": number | null,"id": string,"is_published": boolean,"is_sample": boolean,"language": Database["public"]['Enums']["language_code"],"level": Database["public"]['Enums']["cefr_level"],"source": string,"title": string,"topic_id": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"difficulty"?: number,"hsk_level"?: number | null,"id"?: string,"is_published"?: boolean,"is_sample"?: boolean,"language": Database["public"]['Enums']["language_code"],"level": Database["public"]['Enums']["cefr_level"],"source": string,"title": string,"topic_id"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"difficulty"?: number,"hsk_level"?: number | null,"id"?: string,"is_published"?: boolean,"is_sample"?: boolean,"language"?: Database["public"]['Enums']["language_code"],"level"?: Database["public"]['Enums']["cefr_level"],"source"?: string,"title"?: string,"topic_id"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "videos_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "videos_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_attempts": {
                  Row: {
                    "created_at": string,"id": number,"is_correct": boolean,"level_after": number,"level_before": number,"mode": string,"typed": string,"user_id": string,"vocabulary_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"is_correct": boolean,"level_after": number,"level_before": number,"mode": string,"typed": string,"user_id"?: string,"vocabulary_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"is_correct"?: boolean,"level_after"?: number,"level_before"?: number,"mode"?: string,"typed"?: string,"user_id"?: string,"vocabulary_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_attempts_vocabulary_id_user_id_fkey"
      columns: ["vocabulary_id","user_id"]
isOneToOne: false
      referencedRelation: "vocabulary"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"daily_goal_minutes": number,"display_name": string,"id": string,"role": Database["public"]['Enums']["user_role"],"settings": NonNullable<Json>,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"daily_goal_minutes"?: number,"display_name": string,"id": string,"role"?: Database["public"]['Enums']["user_role"],"settings"?: NonNullable<Json>,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"daily_goal_minutes"?: number,"display_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"],"settings"?: NonNullable<Json>,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"study_sessions": {
                  Row: {
                    "active_seconds": number,"id": string,"kind": Database["public"]['Enums']["session_kind"],"language": Database["public"]['Enums']["language_code"],"last_active_at": string,"lesson_id": string | null,"started_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_seconds"?: number,"id"?: string,"kind": Database["public"]['Enums']["session_kind"],"language": Database["public"]['Enums']["language_code"],"last_active_at"?: string,"lesson_id"?: string | null,"started_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "active_seconds"?: number,"id"?: string,"kind"?: Database["public"]['Enums']["session_kind"],"language"?: Database["public"]['Enums']["language_code"],"last_active_at"?: string,"lesson_id"?: string | null,"started_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "study_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_sessions_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lesson_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_sessions_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"topics": {
                  Row: {
                    "id": number,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"name": string,"slug": string
                  }
                  Update: {
                    "id"?: never,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_skill_ratings": {
                  Row: {
                    "language": Database["public"]['Enums']["language_code"],"n": number,"rating": number,"skill": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "language": Database["public"]['Enums']["language_code"],"n"?: number,"rating": number,"skill": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "language"?: Database["public"]['Enums']["language_code"],"n"?: number,"rating"?: number,"skill"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_skill_ratings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_skill_ratings_history": {
                  Row: {
                    "assessment_id": string,"id": number,"language": Database["public"]['Enums']["language_code"],"n": number,"rating": number,"recorded_at": string,"skill": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment_id": string,"id"?: never,"language": Database["public"]['Enums']["language_code"],"n": number,"rating": number,"recorded_at"?: string,"skill": string,"user_id": string
                  }
                  Update: {
                    "assessment_id"?: string,"id"?: never,"language"?: Database["public"]['Enums']["language_code"],"n"?: number,"rating"?: number,"recorded_at"?: string,"skill"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_skill_ratings_history_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_skill_ratings_history_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"vocabulary": {
                  Row: {
                    "context_sentence": string | null,"created_at": string,"due_at": string,"ease_factor": number,"example": string | null,"examples": (string)[],"id": string,"interval_days": number,"language": Database["public"]['Enums']["language_code"],"lapses": number,"last_reviewed_at": string | null,"last_typed_at": string | null,"meaning_vi": string | null,"notes": string | null,"part_of_speech": string | null,"reading": string | null,"repetitions": number,"review_correct": boolean,"review_input": string,"source_lesson_id": string | null,"source_sentence_id": string | null,"status": Database["public"]['Enums']["vocab_status"],"term": string,"term_normalized": string | null,"topic": string | null,"typing_level": number,"typing_streak": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "context_sentence"?: string | null,"created_at"?: string,"due_at"?: string,"ease_factor"?: number,"example"?: string | null,"examples"?: (string)[],"id"?: string,"interval_days"?: number,"language": Database["public"]['Enums']["language_code"],"lapses"?: number,"last_reviewed_at"?: string | null,"last_typed_at"?: string | null,"meaning_vi"?: string | null,"notes"?: string | null,"part_of_speech"?: string | null,"reading"?: string | null,"repetitions"?: number,"review_correct"?: boolean,"review_input"?: string,"source_lesson_id"?: string | null,"source_sentence_id"?: string | null,"status"?: Database["public"]['Enums']["vocab_status"],"term": string,"term_normalized"?: never,"topic"?: string | null,"typing_level"?: number,"typing_streak"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "context_sentence"?: string | null,"created_at"?: string,"due_at"?: string,"ease_factor"?: number,"example"?: string | null,"examples"?: (string)[],"id"?: string,"interval_days"?: number,"language"?: Database["public"]['Enums']["language_code"],"lapses"?: number,"last_reviewed_at"?: string | null,"last_typed_at"?: string | null,"meaning_vi"?: string | null,"notes"?: string | null,"part_of_speech"?: string | null,"reading"?: string | null,"repetitions"?: number,"review_correct"?: boolean,"review_input"?: string,"source_lesson_id"?: string | null,"source_sentence_id"?: string | null,"status"?: Database["public"]['Enums']["vocab_status"],"term"?: string,"term_normalized"?: never,"topic"?: string | null,"typing_level"?: number,"typing_streak"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vocabulary_source_segment_id_fkey"
      columns: ["source_sentence_id"]
isOneToOne: false
      referencedRelation: "lesson_sentences"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vocabulary_source_video_id_fkey"
      columns: ["source_lesson_id"]
isOneToOne: false
      referencedRelation: "lesson_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vocabulary_source_video_id_fkey"
      columns: ["source_lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vocabulary_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"vocabulary_reviews": {
                  Row: {
                    "duration_ms": number | null,"id": number,"new_ease": number,"new_interval_days": number,"prev_ease": number,"prev_interval_days": number,"rating": Database["public"]['Enums']["review_rating"],"reviewed_at": string,"user_id": string,"vocabulary_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "duration_ms"?: number | null,"id"?: never,"new_ease": number,"new_interval_days": number,"prev_ease": number,"prev_interval_days": number,"rating": Database["public"]['Enums']["review_rating"],"reviewed_at"?: string,"user_id"?: string,"vocabulary_id": string
                  }
                  Update: {
                    "duration_ms"?: number | null,"id"?: never,"new_ease"?: number,"new_interval_days"?: number,"prev_ease"?: number,"prev_interval_days"?: number,"rating"?: Database["public"]['Enums']["review_rating"],"reviewed_at"?: string,"user_id"?: string,"vocabulary_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vocabulary_reviews_vocabulary_id_user_id_fkey"
      columns: ["vocabulary_id","user_id"]
isOneToOne: false
      referencedRelation: "vocabulary"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"word_families": {
                  Row: {
                    "id": string,"note": string | null,"traps": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"note"?: string | null,"traps"?: (string)[]
                  }
                  Update: {
                    "id"?: string,"note"?: string | null,"traps"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"word_family_examples": {
                  Row: {
                    "answer": string,"answer_pos": string,"base_word": string,"family_id": string,"id": number,"sentence": string,"why": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"answer_pos": string,"base_word": string,"family_id": string,"id"?: never,"sentence": string,"why": string
                  }
                  Update: {
                    "answer"?: string,"answer_pos"?: string,"base_word"?: string,"family_id"?: string,"id"?: never,"sentence"?: string,"why"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "word_family_examples_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "word_families"
      referencedColumns: ["id"]
    }
                  ]
                },"word_family_members": {
                  Row: {
                    "family_id": string,"id": number,"meaning_vi": string | null,"pos": string,"word": string
                  }
                  ComputedFields: never
                  Insert: {
                    "family_id": string,"id"?: never,"meaning_vi"?: string | null,"pos": string,"word": string
                  }
                  Update: {
                    "family_id"?: string,"id"?: never,"meaning_vi"?: string | null,"pos"?: string,"word"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "word_family_members_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "word_families"
      referencedColumns: ["id"]
    }
                  ]
                },"word_form_attempts": {
                  Row: {
                    "created_at": string,"exercise": string,"expected": string,"expected_pos": string,"family_id": string,"id": number,"result": string,"typed": string,"typed_pos": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exercise": string,"expected": string,"expected_pos": string,"family_id": string,"id"?: never,"result": string,"typed": string,"typed_pos"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"exercise"?: string,"expected"?: string,"expected_pos"?: string,"family_id"?: string,"id"?: never,"result"?: string,"typed"?: string,"typed_pos"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "word_form_attempts_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "word_families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "word_form_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"writing_feedback": {
                  Row: {
                    "created_at": string,"feedback": NonNullable<Json>,"model": string,"submission_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"feedback": NonNullable<Json>,"model": string,"submission_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"feedback"?: NonNullable<Json>,"model"?: string,"submission_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "writing_feedback_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: true
      referencedRelation: "writing_submissions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "writing_feedback_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"writing_submissions": {
                  Row: {
                    "body": string,"created_at": string,"duration_seconds": number | null,"id": string,"language": Database["public"]['Enums']["language_code"],"metrics": NonNullable<Json>,"prompt": string,"target_words": (string)[],"task_id": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"duration_seconds"?: number | null,"id"?: string,"language": Database["public"]['Enums']["language_code"],"metrics"?: NonNullable<Json>,"prompt": string,"target_words"?: (string)[],"task_id"?: string | null,"title": string,"user_id"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"duration_seconds"?: number | null,"id"?: string,"language"?: Database["public"]['Enums']["language_code"],"metrics"?: NonNullable<Json>,"prompt"?: string,"target_words"?: (string)[],"task_id"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "writing_submissions_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "writing_tasks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "writing_submissions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"writing_sentences": {
                  Row: {
                    "created_at": string,"id": string,"last_practiced_at": string | null,"level": number,"phrase_en": string,"phrase_vi": string,"sentence_en": string,"sentence_vi": string,"topic": string | null,"user_id": string,"wrong_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"last_practiced_at"?: string | null,"level"?: number,"phrase_en": string,"phrase_vi"?: string,"sentence_en": string,"sentence_vi": string,"topic"?: string | null,"user_id"?: string,"wrong_count"?: number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"last_practiced_at"?: string | null,"level"?: number,"phrase_en"?: string,"phrase_vi"?: string,"sentence_en"?: string,"sentence_vi"?: string,"topic"?: string | null,"user_id"?: string,"wrong_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "writing_sentences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"writing_tasks": {
                  Row: {
                    "exam": string,"id": string,"is_active": boolean,"kind": string,"language": Database["public"]['Enums']["language_code"],"level_max": number,"level_min": number,"max_length": number | null,"min_length": number,"prompt": string,"prompt_vi": string | null,"title": string,"topic": string | null,"words": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "exam"?: string,"id": string,"is_active"?: boolean,"kind": string,"language": Database["public"]['Enums']["language_code"],"level_max": number,"level_min": number,"max_length"?: number | null,"min_length": number,"prompt": string,"prompt_vi"?: string | null,"title": string,"topic"?: string | null,"words"?: (string)[]
                  }
                  Update: {
                    "exam"?: string,"id"?: string,"is_active"?: boolean,"kind"?: string,"language"?: Database["public"]['Enums']["language_code"],"level_max"?: number,"level_min"?: number,"max_length"?: number | null,"min_length"?: number,"prompt"?: string,"prompt_vi"?: string | null,"title"?: string,"topic"?: string | null,"words"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "lesson_catalog": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"difficulty": number,"hsk_level": number | null,"id": string,"is_published": boolean,"is_sample": boolean,"language": Database["public"]['Enums']["language_code"],"level": Database["public"]['Enums']["cefr_level"],"sentence_count": number | null,"source": string,"title": string,"topic_id": number | null,"topic_name": string | null,"topic_slug": string | null,"updated_at": string,"word_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "videos_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "videos_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"user_lesson_progress": {
                  Row: {
                    "avg_accuracy": number | null,"completed_at": string | null,"finished_sentences": number | null,"last_sentence_position": number,"last_studied_at": string,"lesson_id": string,"status": Database["public"]['Enums']["progress_status"],"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "learning_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "learning_progress_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lesson_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "learning_progress_video_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_content_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"answer_assessment_item":
{ Args: { "p_assessment": string,"p_duration_ms"?: number,"p_item": string,"p_response": Json }; Returns: Json
                           },
"assessment_skills":
{ Args: { "p_language": Database["public"]['Enums']["language_code"] }; Returns: (string)[]
                           },
"get_assessment_review":
{ Args: { "p_assessment": string }; Returns: Json
                           },
"get_daily_activity":
{ Args: { "p_days"?: number,"p_language"?: Database["public"]['Enums']["language_code"] }; Returns: {
              "active_seconds": number,"attempts": number,"day": string,"reviews": number
            }[]
                           },
"get_hsk_coverage":
{ Args: { "p_version"?: number }; Returns: {
              "known": number,"level": number,"saved": number,"total": number
            }[]
                           },
"get_insight_data":
{ Args: { "p_days"?: number }; Returns: Json
                           },
"get_learning_stats":
{ Args: { "p_days"?: number,"p_language"?: Database["public"]['Enums']["language_code"] }; Returns: Json
                           },
"get_learning_streak":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"get_plan_progress":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"next_assessment_item":
{ Args: { "p_assessment": string }; Returns: Json
                           },
"record_review":
{ Args: { "p_due_at": string,"p_duration_ms"?: number,"p_new_ease": number,"p_new_interval": number,"p_new_reps": number,"p_new_status": Database["public"]['Enums']["vocab_status"],"p_rating": Database["public"]['Enums']["review_rating"],"p_vocabulary_id": string }; Returns: {
              "context_sentence": string | null,
"created_at": string,
"due_at": string,
"ease_factor": number,
"example": string | null,
"examples": (string)[],
"id": string,
"interval_days": number,
"language": Database["public"]['Enums']["language_code"],
"lapses": number,
"last_reviewed_at": string | null,
"last_typed_at": string | null,
"meaning_vi": string | null,
"notes": string | null,
"part_of_speech": string | null,
"reading": string | null,
"repetitions": number,
"review_correct": boolean,
"review_input": string,
"source_lesson_id": string | null,
"source_sentence_id": string | null,
"status": Database["public"]['Enums']["vocab_status"],
"term": string,
"term_normalized": string | null,
"topic": string | null,
"typing_level": number,
"typing_streak": number,
"updated_at": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "vocabulary"
        isOneToOne: true
        isSetofReturn: false
      } },
"record_typing_practice":
{ Args: { "p_correct": boolean,"p_mode": string,"p_typed": string,"p_vocabulary_id": string }; Returns: {
              "context_sentence": string | null,
"created_at": string,
"due_at": string,
"ease_factor": number,
"example": string | null,
"examples": (string)[],
"id": string,
"interval_days": number,
"language": Database["public"]['Enums']["language_code"],
"lapses": number,
"last_reviewed_at": string | null,
"last_typed_at": string | null,
"meaning_vi": string | null,
"notes": string | null,
"part_of_speech": string | null,
"reading": string | null,
"repetitions": number,
"review_correct": boolean,
"review_input": string,
"source_lesson_id": string | null,
"source_sentence_id": string | null,
"status": Database["public"]['Enums']["vocab_status"],
"term": string,
"term_normalized": string | null,
"topic": string | null,
"typing_level": number,
"typing_streak": number,
"updated_at": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "vocabulary"
        isOneToOne: true
        isSetofReturn: false
      } },
"set_plan_item_status":
{ Args: { "p_day": string,"p_key": string,"p_status": string }; Returns: Json
                           },
"start_assessment":
{ Args: { "p_kind": string,"p_language": Database["public"]['Enums']["language_code"],"p_start_level"?: number }; Returns: string
                           }
          }
          Enums: {
            "cefr_level": "beginner"|"elementary"|"intermediate"|"upper_intermediate"|"advanced","language_code": "en"|"zh","progress_status": "in_progress"|"completed","review_rating": "again"|"hard"|"good"|"easy","session_kind": "dictation"|"review","user_role": "learner"|"admin","vocab_status": "new"|"learning"|"reviewing"|"mastered"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "cefr_level": ["beginner", "elementary", "intermediate", "upper_intermediate", "advanced"],"language_code": ["en", "zh"],"progress_status": ["in_progress", "completed"],"review_rating": ["again", "hard", "good", "easy"],"session_kind": ["dictation", "review"],"user_role": ["learner", "admin"],"vocab_status": ["new", "learning", "reviewing", "mastered"]
          }
        }
} as const
