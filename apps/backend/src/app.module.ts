import { Module, Injectable, Controller, Post, Body, Get, Param, Req, UnauthorizedException, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

@Injectable()
class PrismaService extends PrismaClient {}

@Injectable()
class AuthService {
  constructor(private prisma: PrismaService) {}

  async signup(body: any) {
    const { name, email, password, role } = body;
    if (!name || !email || !password || !role) {
      throw new BadRequestException('Missing fields');
    }
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new BadRequestException('Email already used');
    const hashed = await bcrypt.hash(password, 10);
    const user = await this.prisma.user.create({
      data: { name, email, password: hashed, role }
    });
    return this.sign(user);
  }

  async login(body: any) {
    const { email, password } = body;
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');
    return this.sign(user);
  }

  sign(user: any) {
    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
    return { token };
  }

  verifyToken(authHeader?: string) {
    if (!authHeader) throw new UnauthorizedException('No token');
    const [, token] = authHeader.split(' ');
    try {
      return jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}

@Injectable()
class CompetitionService {
  constructor(private prisma: PrismaService) {}

  async create(body: any, user: any) {
    if (user.role !== UserRole.ORGANIZER) throw new UnauthorizedException('Organizer only');
    const { title, description, tags, capacity, regDeadline, startTime } = body;
    if (!title || !description || !capacity || !regDeadline || !startTime) {
      throw new BadRequestException('Missing fields');
    }
    const comp = await this.prisma.competition.create({
      data: {
        title,
        description,
        tags: tags || [],
        capacity: Number(capacity),
        regDeadline: new Date(regDeadline),
        startTime: new Date(startTime),
        createdById: user.sub
      }
    });
    return { id: comp.id };
  }

  async list() {
    return this.prisma.competition.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }

  async getOne(id: number) {
    const comp = await this.prisma.competition.findUnique({ where: { id } });
    if (!comp) throw new NotFoundException('Not found');
    return comp;
  }

  async register(id: number, user: any) {
    if (user.role !== UserRole.PARTICIPANT) throw new UnauthorizedException('Participant only');
    const comp = await this.prisma.competition.findUnique({ where: { id } });
    if (!comp) throw new NotFoundException('Competition not found');

    const now = new Date();
    if (now > comp.regDeadline) throw new BadRequestException('Registration closed');

    const count = await this.prisma.registration.count({ where: { competitionId: id } });
    if (count >= comp.capacity) throw new ConflictException('Competition full');

    const existing = await this.prisma.registration.findFirst({
      where: { competitionId: id, userId: user.sub }
    });
    if (existing) throw new ConflictException('Already registered');

    const reg = await this.prisma.registration.create({
      data: {
        userId: user.sub,
        competitionId: id
      }
    });

    // simulate confirmation email
    await this.prisma.mailBox.create({
      data: {
        userId: user.sub,
        to: user.email,
        subject: `Registration confirmed for ${comp.title}`,
        body: `Hi, your registration for ${comp.title} is confirmed.`
      }
    });

    return { id: reg.id };
  }

  async registrationsForUser(userId: number) {
    return this.prisma.registration.findMany({
      where: { userId },
      include: { competition: true }
    });
  }

  async mailboxForUser(userId: number) {
    return this.prisma.mailBox.findMany({
      where: { userId },
      orderBy: { sentAt: 'desc' }
    });
  }
}

@Controller('auth')
class AuthController {
  constructor(private auth: AuthService) {}

  @Post('signup')
  signup(@Body() body: any) {
    return this.auth.signup(body);
  }

  @Post('login')
  login(@Body() body: any) {
    return this.auth.login(body);
  }
}

@Controller('competitions')
class CompetitionController {
  constructor(private auth: AuthService, private comps: CompetitionService) {}

  @Post()
  async create(@Req() req: any, @Body() body: any) {
    const user = this.auth.verifyToken(req.headers['authorization']);
    return this.comps.create(body, user);
  }

  @Get()
  list() {
    return this.comps.list();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.comps.getOne(Number(id));
  }

  @Post(':id/register')
  async register(@Req() req: any, @Param('id') id: string) {
    const user = this.auth.verifyToken(req.headers['authorization']);
    return this.comps.register(Number(id), user);
  }
}

@Controller('me')
class MeController {
  constructor(private auth: AuthService, private comps: CompetitionService) {}

  @Get('registrations')
  async regs(@Req() req: any) {
    const user = this.auth.verifyToken(req.headers['authorization']);
    return this.comps.registrationsForUser(user.sub);
  }

  @Get('mailbox')
  async mailbox(@Req() req: any) {
    const user = this.auth.verifyToken(req.headers['authorization']);
    return this.comps.mailboxForUser(user.sub);
  }
}

@Module({
  imports: [ConfigModule.forRoot()],
  providers: [PrismaService, AuthService, CompetitionService],
  controllers: [AuthController, CompetitionController, MeController]
})
export class AppModule {}
