import { PartialType } from '@nestjs/swagger';
import { IsArray, IsDateString, IsEmail, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class LoginDto { @IsEmail() email!: string; @IsString() @MinLength(8) password!: string; }
export class ProjectDto {
  @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @IsString() @MinLength(2) @MaxLength(100) client!: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsDateString() dueDate!: string;
}
export class ProjectPatchDto extends PartialType(ProjectDto) {}
export class TaskDto {
  @IsString() @MinLength(2) @MaxLength(160) title!: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsIn(['TODO', 'IN_PROGRESS', 'DONE']) status!: string;
  @IsIn(['LOW', 'MEDIUM', 'HIGH']) priority!: string;
  @IsString() assigneeId!: string;
  @IsDateString() dueDate!: string;
}
export class TaskPatchDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160) title?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsIn(['TODO', 'IN_PROGRESS', 'DONE']) status?: string;
  @IsOptional() @IsIn(['LOW', 'MEDIUM', 'HIGH']) priority?: string;
  @IsOptional() @IsString() assigneeId?: string;
  @IsOptional() @IsDateString() dueDate?: string;
}
export class TaskQueryDto {
  @IsOptional() @IsUUID('4') projectId?: string;
  @IsOptional() @IsUUID('4') assigneeId?: string;
  @IsOptional() @IsIn(['TODO','IN_PROGRESS','DONE']) status?: string;
  @IsOptional() @IsIn(['LOW','MEDIUM','HIGH']) priority?: string;
  @IsOptional() @IsDateString() dueDate?: string;
  @IsOptional() @IsString() @MaxLength(160) search?: string;
}
export class MembersDto { @IsArray() @IsUUID('4', { each: true }) userIds!: string[]; }
