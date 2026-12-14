#include "Gameplay/Tides2DCharacter.h"
#include "PaperFlipbookComponent.h"
#include "PaperFlipbook.h"
#include "GameFramework/SpringArmComponent.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/CharacterMovementComponent.h"

ATides2DCharacter::ATides2DCharacter()
{
	PrimaryActorTick.bCanEverTick = true;

	// Disable automatic 3D mesh yaw rotation so our 8-directional sprite controls facing cleanly
	bUseControllerRotationYaw = false;
	GetCharacterMovement()->bOrientRotationToMovement = false;

	// Pure-2D pawn: hide the default 3D skeletal mesh so only the layered flipbooks render
	GetMesh()->SetHiddenInGame(true);
	GetMesh()->SetCastShadow(false);

	// 2.5D Angled HD-2D Camera Setup
	CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
	CameraBoom->SetupAttachment(RootComponent);
	CameraBoom->TargetArmLength = 650.0f;
	CameraBoom->SetRelativeRotation(FRotator(-38.0f, 0.0f, 0.0f));
	CameraBoom->bDoCollisionTest = false;
	CameraBoom->bInheritPitch = false;
	CameraBoom->bInheritYaw = false;
	CameraBoom->bInheritRoll = false;

	FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
	FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
	FollowCamera->FieldOfView = 55.0f;

	// Base Body 16-bit Sprite (wearing censored abaca undergarments by default)
	BaseBodySprite = CreateDefaultSubobject<UPaperFlipbookComponent>(TEXT("BaseBodySprite"));
	BaseBodySprite->SetupAttachment(RootComponent);
	BaseBodySprite->SetCastShadow(true);

	// Modular Hair & Weapon layers stacked slightly forward on X to prevent Z-fighting
	HairLayerSprite = CreateDefaultSubobject<UPaperFlipbookComponent>(TEXT("HairLayerSprite"));
	HairLayerSprite->SetupAttachment(BaseBodySprite);
	HairLayerSprite->SetRelativeLocation(FVector(0.5f, 0.0f, 0.0f));

	WeaponLayerSprite = CreateDefaultSubobject<UPaperFlipbookComponent>(TEXT("WeaponLayerSprite"));
	WeaponLayerSprite->SetupAttachment(BaseBodySprite);
	WeaponLayerSprite->SetRelativeLocation(FVector(1.0f, 0.0f, 0.0f));
}

void ATides2DCharacter::BeginPlay()
{
	Super::BeginPlay();
	RefreshLayeredFlipbooks(false);
}

void ATides2DCharacter::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);

	// 1. Billboard sprite yaw toward active camera so 2.5D plane never skews edge-on
	if (FollowCamera && BaseBodySprite)
	{
		const FRotator CamRot = FollowCamera->GetComponentRotation();
		BaseBodySprite->SetWorldRotation(FRotator(0.0f, CamRot.Yaw + 90.0f, 0.0f));
	}

	// 2. Automatically drive Idle / Walk / Run states from WASD velocity
	if (CurrentAnimState == ESpriteAnimState::Idle ||
		CurrentAnimState == ESpriteAnimState::Walk ||
		CurrentAnimState == ESpriteAnimState::Run)
	{
		const FVector Velocity = GetVelocity();
		const float Speed2D = Velocity.Size2D();

		if (Speed2D > 10.0f)
		{
			UpdateFacingFromVector(Velocity);
			const ESpriteAnimState TargetLocomotion = (Speed2D > 360.0f) ? ESpriteAnimState::Run : ESpriteAnimState::Walk;
			SetSpriteAnimState(TargetLocomotion, false);
		}
		else
		{
			SetSpriteAnimState(ESpriteAnimState::Idle, false);
		}
	}
}

void ATides2DCharacter::UpdateFacingFromVector(const FVector& WorldDirection)
{
	if (WorldDirection.SizeSquared2D() < KINDA_SMALL_NUMBER)
	{
		return;
	}

	LastNonZeroFacingDir = WorldDirection.GetSafeNormal2D();
	const ECardinal8Direction NewDir = CalculateRelative8Direction(LastNonZeroFacingDir);

	if (NewDir != CurrentDirection)
	{
		CurrentDirection = NewDir;
		// Preserve playback frame when rotating mid-walk/run so footsteps stay seamless
		RefreshLayeredFlipbooks(true);
	}
}

ECardinal8Direction ATides2DCharacter::CalculateRelative8Direction(const FVector& WorldDirection) const
{
	// Calculate angle relative to camera forward/right vectors
	const FVector CamForward = FollowCamera ? FollowCamera->GetForwardVector().GetSafeNormal2D() : FVector::ForwardVector;
	const FVector CamRight = FollowCamera ? FollowCamera->GetRightVector().GetSafeNormal2D() : FVector::RightVector;

	const float ForwardDot = FVector::DotProduct(WorldDirection, CamForward); // +1 = Up (away from camera), -1 = Down (toward camera)
	const float RightDot = FVector::DotProduct(WorldDirection, CamRight);     // +1 = Right, -1 = Left

	// Angle in degrees [-180, 180], where 0 = Right, 90 = Up, -90 = Down, +-180 = Left
	const float AngleDeg = FMath::RadiansToDegrees(FMath::Atan2(ForwardDot, RightDot));

	if (AngleDeg >= -22.5f && AngleDeg < 22.5f)        return ECardinal8Direction::Right;
	if (AngleDeg >= 22.5f && AngleDeg < 67.5f)         return ECardinal8Direction::UpRight;
	if (AngleDeg >= 67.5f && AngleDeg < 112.5f)        return ECardinal8Direction::Up;
	if (AngleDeg >= 112.5f && AngleDeg < 157.5f)       return ECardinal8Direction::UpLeft;
	if (AngleDeg >= 157.5f || AngleDeg < -157.5f)      return ECardinal8Direction::Left;
	if (AngleDeg >= -157.5f && AngleDeg < -112.5f)     return ECardinal8Direction::DownLeft;
	if (AngleDeg >= -112.5f && AngleDeg < -67.5f)      return ECardinal8Direction::Down;
	return ECardinal8Direction::DownRight;
}

void ATides2DCharacter::SetSpriteAnimState(ESpriteAnimState NewState, bool bResetFrame)
{
	if (CurrentAnimState == NewState && !bResetFrame)
	{
		return;
	}

	CurrentAnimState = NewState;
	RefreshLayeredFlipbooks(!bResetFrame);
}

void ATides2DCharacter::RefreshLayeredFlipbooks(bool bPreserveFramePosition)
{
	const float SavedPlaybackPos = (bPreserveFramePosition && BaseBodySprite)
		? BaseBodySprite->GetPlaybackPosition()
		: 0.0f;

	// Determine effective lookup direction if mirroring Left sprites for Right
	ECardinal8Direction LookupDir = CurrentDirection;
	bool bFlipHorizontal = false;

	if (bMirrorLeftSpritesForRight)
	{
		if (CurrentDirection == ECardinal8Direction::Right)
		{
			LookupDir = ECardinal8Direction::Left;
			bFlipHorizontal = true;
		}
		else if (CurrentDirection == ECardinal8Direction::UpRight)
		{
			LookupDir = ECardinal8Direction::UpLeft;
			bFlipHorizontal = true;
		}
		else if (CurrentDirection == ECardinal8Direction::DownRight)
		{
			LookupDir = ECardinal8Direction::DownLeft;
			bFlipHorizontal = true;
		}
	}

	// Only the root body layer owns the mirror sign: child layers (Hair, Weapon) inherit the
	// flip through attachment, so flipping them too would cancel the mirror out.
	auto ApplyLayerFlipbook = [&](UPaperFlipbookComponent* SpriteComp, const TMap<ESpriteAnimState, FDirectionalFlipbookSet>& Table, bool bOwnsMirrorSign)
	{
		if (!SpriteComp) return;

		FVector CurrentScale = SpriteComp->GetRelativeScale3D();
		if (bOwnsMirrorSign)
		{
			CurrentScale.X = FMath::Abs(CurrentScale.X) * (bFlipHorizontal ? -1.0f : 1.0f);
		}
		else
		{
			CurrentScale.X = FMath::Abs(CurrentScale.X);
		}
		SpriteComp->SetRelativeScale3D(CurrentScale);

		if (const FDirectionalFlipbookSet* DirSet = Table.Find(CurrentAnimState))
		{
			if (const TObjectPtr<UPaperFlipbook>* FoundFlipbook = DirSet->DirectionFlipbooks.Find(LookupDir))
			{
				if (*FoundFlipbook && SpriteComp->GetFlipbook() != *FoundFlipbook)
				{
					SpriteComp->SetFlipbook(*FoundFlipbook);
					if (bPreserveFramePosition)
					{
						SpriteComp->SetPlaybackPosition(SavedPlaybackPos, false);
					}
					SpriteComp->Play();
				}
			}
		}
	};

	ApplyLayerFlipbook(BaseBodySprite, BodyAnimTable, true);
	ApplyLayerFlipbook(HairLayerSprite, HairAnimTable, false);
	ApplyLayerFlipbook(WeaponLayerSprite, WeaponAnimTable, false);
}

void ATides2DCharacter::Apply2DAppearanceScaleAndTints(
	float HeightNormalized,
	float WeightNormalized,
	FLinearColor SkinTint,
	FLinearColor HairTint)
{
	if (!BaseBodySprite)
	{
		return;
	}

	const float ClampedHeight = FMath::Clamp(HeightNormalized, 0.0f, 1.0f);
	const float ClampedWeight = FMath::Clamp(WeightNormalized, 0.0f, 1.0f);

	const float ScaleZ = FMath::Lerp(0.90f, 1.12f, ClampedHeight);
	const float ScaleX = FMath::Lerp(0.92f, 1.15f, ClampedWeight);
	const float SignX = (BaseBodySprite->GetRelativeScale3D().X < 0.0f) ? -1.0f : 1.0f;

	BaseBodySprite->SetRelativeScale3D(FVector(ScaleX * SignX, 1.0f, ScaleZ));
	BaseBodySprite->SetSpriteColor(SkinTint);

	if (HairLayerSprite)
	{
		HairLayerSprite->SetSpriteColor(HairTint);
	}
}
