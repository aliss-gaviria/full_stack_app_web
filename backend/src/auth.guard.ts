import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { LilaService } from './lila.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly service: LilaService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) throw new UnauthorizedException('Inicia sesión para continuar');
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
      req.user = await this.service.getUser(payload.sub);
      return true;
    } catch { throw new UnauthorizedException('Sesión inválida o vencida'); }
  }
}
