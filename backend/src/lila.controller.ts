import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from './auth.guard';
import { LilaService } from './lila.service';
import { LoginDto, MembersDto, ProjectDto, ProjectPatchDto, TaskDto, TaskPatchDto, TaskQueryDto } from './dto';

@ApiTags('Lila')
@Controller('')
export class LilaController {
  constructor(@Inject(LilaService) private readonly service: LilaService) {}

  @Post('auth/login') @ApiOperation({ summary: 'Iniciar sesión y recibir token JWT' })
  login(@Body() dto: LoginDto) { return this.service.login(dto.email,dto.password); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Get('auth/me') currentUser(@Req() req: any) { return req.user; }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Get('projects') listProjects(@Req() req: any) { return this.service.listProjects(req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Get('projects/:id') getProject(@Param('id') id: string,@Req() req: any) { return this.service.getProject(id,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Post('projects') createProject(@Body() dto: ProjectDto,@Req() req: any) { return this.service.createProject(dto,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Patch('projects/:id') updateProject(@Param('id') id: string,@Body() dto: ProjectPatchDto,@Req() req: any) { return this.service.updateProject(id,dto,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Delete('projects/:id') deleteProject(@Param('id') id: string,@Req() req: any) { return this.service.deleteProject(id,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Put('projects/:id/members') replaceMembers(@Param('id') id: string,@Body() dto: MembersDto,@Req() req: any) { return this.service.replaceMembers(id,dto.userIds,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Get('users') listUsers(@Req() req: any) { return this.service.listUsers(req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @ApiQuery({ type: TaskQueryDto })
  @Get('tasks') listTasks(@Query() filters: TaskQueryDto,@Req() req: any) { return this.service.listTasks(filters,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Post('projects/:id/tasks') createTask(@Param('id') id: string,@Body() dto: TaskDto,@Req() req: any) { return this.service.createTask(id,dto,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Patch('tasks/:id') updateTask(@Param('id') id: string,@Body() dto: TaskPatchDto,@Req() req: any) { return this.service.updateTask(id,dto,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Delete('tasks/:id') deleteTask(@Param('id') id: string,@Req() req: any) { return this.service.deleteTask(id,req.user); }

  @UseGuards(AuthGuard) @ApiBearerAuth()
  @Get('tasks/:id/history') taskHistory(@Param('id') id: string,@Req() req: any) { return this.service.taskHistory(id,req.user); }
}
