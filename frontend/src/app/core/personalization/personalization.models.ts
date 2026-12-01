import { Career } from '../careers/career.models';
import { LibraryResource,MediaItem,Story } from '../content/content.models';

export type SavedContent=Career|LibraryResource|MediaItem|Story;
export interface SavedItem { id:number; type:'career'|'resource'|'multimedia'|'story'; note:string|null; updated_at:string; item:SavedContent }
export interface RecentItem { id:number; type:'career'|'resource'|'multimedia'; first_viewed_at:string; last_viewed_at:string; view_count:number; item:Career|LibraryResource|MediaItem }

export interface SkillGapMatchedSkill { id:number; name:string; importance:'required'|'recommended'; weight:number; user_proficiency:string }
export interface SkillGapMissingSkill { id:number; name:string; importance:'required'|'recommended'; weight:number }
export interface SkillGapResourceRef { id:number; title:string; slug:string; type:string; category:string }
export interface SkillGapMediaRef { id:number; title:string; slug:string; type:string; category:string; duration_seconds:number|null }
export interface SkillGapAnalysis {
  career_id:number;
  career_slug:string;
  career_title:string;
  readiness_score:number;
  total_skills:number;
  matched_count:number;
  missing_count:number;
  matched_skills:SkillGapMatchedSkill[];
  missing_skills:SkillGapMissingSkill[];
  roadmap_id:number|null;
  recommended_resources:SkillGapResourceRef[];
  recommended_multimedia:SkillGapMediaRef[];
}

export interface RoadmapStep {
  id:number;
  title:string;
  category:'skill'|'education'|'milestone'|'custom';
  description:string|null;
  sort_order:number;
  is_completed:boolean;
  completed_at:string|null;
}

export interface CareerRoadmap {
  id:number;
  status:'active'|'completed';
  target_date:string|null;
  progress:number;
  completed_steps:number;
  total_steps:number;
  readiness_score:number;
  missing_skills_count:number;
  updated_at:string;
  career:{ id:number; title:string; slug:string; domain:{ id:number; name:string; slug:string } };
  steps:RoadmapStep[];
}

export interface DashboardRoadmapSummary {
  id:number;
  status:'active'|'completed';
  target_date:string|null;
  progress:number;
  completed_steps:number;
  total_steps:number;
  next_step:string|null;
  career:{ id:number; title:string; slug:string; domain:string };
}

export interface DashboardData {
  passport:{completion:number;skills_count:number;interests_count:number};
  latest_quiz:null|{attempt_id:number;completed_at:string;dimensions:Record<string,number>;recommendations:{score:number;factors:Record<string,number>;career:Career}[]};
  saved:{bookmark_id:number;note:string|null;career:Career}[];
  recent:{last_viewed_at:string;view_count:number;career:Career}[];
  similar:{career:Career}[];
  trending:{engagement_count:number;career:Career}[];
  roadmaps?:DashboardRoadmapSummary[];
}
