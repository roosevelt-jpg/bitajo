import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import {
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { CardsService } from "./cards.service";

class ShippingDto {
  @IsString()
  name!: string;

  @IsString()
  line1!: string;

  @IsString()
  city!: string;

  @IsString()
  country!: string;

  @IsOptional()
  @IsString()
  postalCode?: string;
}

class IssueDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsString()
  product?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ShippingDto)
  shippingAddress?: ShippingDto;
}

class FreezeDto {
  @IsString()
  userId!: string;

  @IsString()
  cardId!: string;

  @IsBoolean()
  freeze!: boolean;
}

class TopUpDto {
  @IsString()
  userId!: string;

  @IsString()
  cardId!: string;

  @IsString()
  amountMinor!: string;

  @IsString()
  @Length(6, 6)
  pin!: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class ControlsDto {
  @IsString()
  userId!: string;

  @IsString()
  cardId!: string;

  @IsOptional()
  @IsString()
  dailyLimitMinor?: string;

  @IsOptional()
  @IsString()
  monthlyLimitMinor?: string;

  @IsOptional()
  @IsBoolean()
  onlineEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  atmEnabled?: boolean;

  @IsOptional()
  @IsArray()
  mccBlocks?: string[];
}

class PinDto {
  @IsString()
  userId!: string;

  @IsString()
  cardId!: string;

  @IsString()
  pinBlock!: string;
}

class ThreeDsCreateDto {
  @IsString()
  userId!: string;

  @IsString()
  cardId!: string;

  @IsString()
  amountMinor!: string;

  @IsString()
  merchantName!: string;
}

class ThreeDsResolveDto {
  @IsString()
  userId!: string;

  @IsString()
  challengeId!: string;

  @IsBoolean()
  approve!: boolean;
}

@Controller("cards")
export class CardsController {
  constructor(private readonly cards: CardsService) {}

  @Post("issue")
  issue(@Body() body: IssueDto) {
    return this.cards.issue(body);
  }

  @Get("products/:userId")
  products(@Param("userId") userId: string) {
    return this.cards.products(userId);
  }

  @Get(":userId")
  list(@Param("userId") userId: string) {
    return this.cards.list(userId);
  }

  @Post("freeze")
  freeze(@Body() body: FreezeDto) {
    return this.cards.freeze(body);
  }

  @Post("top-up")
  topUp(@Body() body: TopUpDto) {
    return this.cards.topUp(body);
  }

  @Post("controls")
  controls(@Body() body: ControlsDto) {
    return this.cards.setControls(body);
  }

  @Post("pin")
  pin(@Body() body: PinDto) {
    return this.cards.setPin(body);
  }

  @Post("3ds/create")
  create3ds(@Body() body: ThreeDsCreateDto) {
    return this.cards.createThreeDs(body);
  }

  @Post("3ds/resolve")
  resolve3ds(@Body() body: ThreeDsResolveDto) {
    return this.cards.resolveThreeDs(body);
  }
}
