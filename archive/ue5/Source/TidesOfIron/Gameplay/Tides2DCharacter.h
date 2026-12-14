#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameplayTagContainer.h"
#include "Tides2DCharacter.generated.h"

class UPaperFlipbookComponent;
class UPaperFlipbook;
class USpringArmComponent;
class UCameraComponent;

UENUM(BlueprintType)
enum class ECardinal8Direction : uint8
{
	Down,
	DownLeft,
	Left,
	UpLeft,
	Up,
	UpRight,
	Right,
	DownRight
};

UENUM(BlueprintType)
enum class ESpriteAnimState : uint8
{
	Idle,
	Walk,
	Run,
	Dodge,
	AttackLight,
	AttackHeavy,
	SkillCast,
	HitReact,
	Death,
	Victory,
	WeaponSwap,
	ParryDeflect,
	Skill_HanumanLeap,
	Skill_RapidVolley,
	Skill_TotemSummon,
	Skill_SakYantBuff,
	BacklashMisfire,
	JumpFallLand,
	ShrineKneel,
	UltimateFinisher
};

USTRUCT(BlueprintType)
struct FDirectionalFlipbookSet
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	TMap<ECardinal8Direction, TObjectPtr<UPaperFlipbook>> DirectionFlipbooks;
};

UCLASS()
class TIDESOFIRON_API ATides2DCharacter : public ACharacter
{
	GENERATED_BODY()

public:
	ATides2DCharacter();

	virtual void Tick(float DeltaTime) override;

	/** Updates facing direction from WASD movement or mouse aim vector */
	UFUNCTION(BlueprintCallable, Category = "Tides2D|Animation")
	void UpdateFacingFromVector(const FVector& WorldDirection);

	/** Switches animation state (Idle, Walk, Run, Attack, Skill, Death) while preserving current frame phase */
	UFUNCTION(BlueprintCallable, Category = "Tides2D|Animation")
	void SetSpriteAnimState(ESpriteAnimState NewState, bool bResetFrame = false);

	/** Applies 16-bit height/weight proportions and skin/hair tints cleanly */
	UFUNCTION(BlueprintCallable, Category = "Tides2D|Customization")
	void Apply2DAppearanceScaleAndTints(
		float HeightNormalized,
		float WeightNormalized,
		FLinearColor SkinTint,
		FLinearColor HairTint
	);

protected:
	virtual void BeginPlay() override;

	/** Resolves relative camera-space angle into one of 8 crisp directional tracks */
	ECardinal8Direction CalculateRelative8Direction(const FVector& WorldDirection) const;

	/** Refreshes active flipbooks across Body, Hair, and Weapon layers */
	void RefreshLayeredFlipbooks(bool bPreserveFramePosition);

	// --- 2.5D Camera & Layered Sprite Components ---
	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Tides2D|Camera")
	TObjectPtr<USpringArmComponent> CameraBoom;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Tides2D|Camera")
	TObjectPtr<UCameraComponent> FollowCamera;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Tides2D|Sprites")
	TObjectPtr<UPaperFlipbookComponent> BaseBodySprite;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Tides2D|Sprites")
	TObjectPtr<UPaperFlipbookComponent> HairLayerSprite;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Tides2D|Sprites")
	TObjectPtr<UPaperFlipbookComponent> WeaponLayerSprite;

	// --- Flipbook Animation Tables (Assign 24-32 FPS 16-bit Flipbooks in Blueprint) ---
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Tides2D|Flipbooks")
	TMap<ESpriteAnimState, FDirectionalFlipbookSet> BodyAnimTable;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Tides2D|Flipbooks")
	TMap<ESpriteAnimState, FDirectionalFlipbookSet> HairAnimTable;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Tides2D|Flipbooks")
	TMap<ESpriteAnimState, FDirectionalFlipbookSet> WeaponAnimTable;

	/** Optional horizontal flip when reusing Left-facing art for Right-facing directions */
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Tides2D|Animation")
	bool bMirrorLeftSpritesForRight = true;

private:
	ECardinal8Direction CurrentDirection = ECardinal8Direction::Down;
	ESpriteAnimState CurrentAnimState = ESpriteAnimState::Idle;
	FVector LastNonZeroFacingDir = FVector(-1.0f, 0.0f, 0.0f);
};
