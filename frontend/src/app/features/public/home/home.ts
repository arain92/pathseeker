import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicShell } from '../../../layout/public-shell/public-shell';

@Component({selector:'app-home',imports:[PublicShell,RouterLink],templateUrl:'./home.html',styleUrl:'./home.scss'})
export class Home {
  protected readonly pointer=signal({x:50,y:45});
  protected readonly domains=[{name:'Technology',slug:'technology'},{name:'Healthcare',slug:'healthcare'},{name:'Business',slug:'business'},{name:'Engineering',slug:'engineering'},{name:'Arts & Design',slug:'arts-design'},{name:'Education',slug:'education'},{name:'Finance',slug:'finance'},{name:'Science',slug:'science'},{name:'Media',slug:'media'},{name:'Public Service',slug:'public-service'}];
  protected readonly steps=['Build your Career Passport','Take the Interest Quiz','Discover career matches','Explore career roadmaps','Save and build your journey'];
  protected track(event:PointerEvent):void{const target=event.currentTarget as HTMLElement;const box=target.getBoundingClientRect();this.pointer.set({x:(event.clientX-box.left)/box.width*100,y:(event.clientY-box.top)/box.height*100});}
}
