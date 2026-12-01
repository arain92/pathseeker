import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiResponse } from '../auth/auth.models';
import { CareerRoadmap, DashboardData, RecentItem, SavedItem, SkillGapAnalysis } from './personalization.models';

@Injectable({providedIn:'root'})
export class PersonalizationService {
  private readonly http=inject(HttpClient); private readonly api='/api';
  dashboard():Observable<DashboardData>{return this.http.get<ApiResponse<DashboardData>>(`${this.api}/dashboard`).pipe(map(r=>r.data));}
  saved(search=''):Observable<SavedItem[]>{const params=search?new HttpParams().set('search',search):undefined;return this.http.get<ApiResponse<SavedItem[]>>(`${this.api}/bookmarks`,{params}).pipe(map(r=>r.data));}
  saveCareer(id:number):Observable<SavedItem>{return this.http.post<ApiResponse<SavedItem>>(`${this.api}/bookmarks`,{type:'career',id}).pipe(map(r=>r.data));}
  saveItem(type:'resource'|'multimedia'|'story',id:number):Observable<SavedItem>{return this.http.post<ApiResponse<SavedItem>>(`${this.api}/bookmarks`,{type,id}).pipe(map(r=>r.data));}
  updateNote(id:number,note:string|null):Observable<SavedItem>{return this.http.patch<ApiResponse<SavedItem>>(`${this.api}/bookmarks/${id}`,{note}).pipe(map(r=>r.data));}
  remove(id:number):Observable<void>{return this.http.delete<ApiResponse<null>>(`${this.api}/bookmarks/${id}`).pipe(map(()=>undefined));}
  recordCareerView(id:number):Observable<RecentItem>{return this.http.post<ApiResponse<RecentItem>>(`${this.api}/recent-views`,{type:'career',id}).pipe(map(r=>r.data));}
  recordView(type:'resource'|'multimedia',id:number):Observable<RecentItem>{return this.http.post<ApiResponse<RecentItem>>(`${this.api}/recent-views`,{type,id}).pipe(map(r=>r.data));}

  skillGap(slug:string):Observable<SkillGapAnalysis>{return this.http.get<ApiResponse<SkillGapAnalysis>>(`${this.api}/careers/${slug}/skill-gap`).pipe(map(r=>r.data));}
  claimSkill(skillId:number,proficiency=2,careerSlug?:string):Observable<SkillGapAnalysis|null>{
    return this.http.post<ApiResponse<SkillGapAnalysis|null>>(`${this.api}/profile/skills`,{skill_id:skillId,proficiency,career_slug:careerSlug}).pipe(map(r=>r.data));
  }

  roadmaps():Observable<CareerRoadmap[]>{return this.http.get<ApiResponse<CareerRoadmap[]>>(`${this.api}/roadmaps`).pipe(map(r=>r.data));}
  createRoadmap(careerId:number,targetDate?:string|null):Observable<CareerRoadmap>{
    return this.http.post<ApiResponse<CareerRoadmap>>(`${this.api}/roadmaps`,{career_id:careerId,target_date:targetDate||null}).pipe(map(r=>r.data));
  }
  updateRoadmap(roadmapId:number,targetDate:string|null):Observable<CareerRoadmap>{
    return this.http.patch<ApiResponse<CareerRoadmap>>(`${this.api}/roadmaps/${roadmapId}`,{target_date:targetDate}).pipe(map(r=>r.data));
  }
  deleteRoadmap(roadmapId:number):Observable<void>{
    return this.http.delete<ApiResponse<null>>(`${this.api}/roadmaps/${roadmapId}`).pipe(map(()=>undefined));
  }
  addRoadmapStep(roadmapId:number,payload:{title:string;category:'skill'|'education'|'milestone'|'custom';description?:string}):Observable<CareerRoadmap>{
    return this.http.post<ApiResponse<CareerRoadmap>>(`${this.api}/roadmaps/${roadmapId}/steps`,payload).pipe(map(r=>r.data));
  }
  toggleRoadmapStep(roadmapId:number,stepId:number,isCompleted:boolean):Observable<CareerRoadmap>{
    return this.http.patch<ApiResponse<CareerRoadmap>>(`${this.api}/roadmaps/${roadmapId}/steps/${stepId}`,{is_completed:isCompleted}).pipe(map(r=>r.data));
  }
  deleteRoadmapStep(roadmapId:number,stepId:number):Observable<void>{
    return this.http.delete<ApiResponse<null>>(`${this.api}/roadmaps/${roadmapId}/steps/${stepId}`).pipe(map(()=>undefined));
  }
}
