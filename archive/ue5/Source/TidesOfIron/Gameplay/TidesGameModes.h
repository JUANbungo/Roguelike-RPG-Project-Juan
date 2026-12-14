#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "TidesGameModes.generated.h"

class UUserWidget;

/**
 * GameMode for L_MainMenu:
 * Automatically spawns WBP_MainMenu on BeginPlay and enables UI cursor mode.
 */
UCLASS()
class TIDESOFIRON_API ATidesMenuGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	ATidesMenuGameMode();

protected:
	virtual void BeginPlay() override;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "TidesOfIron|UI")
	TSoftClassPtr<UUserWidget> MainMenuWidgetClass;
};

/**
 * GameMode for L_ShrineCharacterCreator:
 * Spawns WBP_GuidePortraitBox (Master Juan Bungo) and optional WBP_CharacterCreator
 * while keeping the 16-bit Player Preview visible in the Shrine.
 */
UCLASS()
class TIDESOFIRON_API ATidesCreatorGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	ATidesCreatorGameMode();

protected:
	virtual void BeginPlay() override;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "TidesOfIron|UI")
	TSoftClassPtr<UUserWidget> GuidePortraitWidgetClass;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "TidesOfIron|UI")
	TSoftClassPtr<UUserWidget> CharacterCreatorWidgetClass;
};

/**
 * GameMode for L_CombatTestArena:
 * Assigns ATides2DCharacter as DefaultPawn and ATidesActionPlayerController for WASD + Mouse + 1-9 combat.
 */
UCLASS()
class TIDESOFIRON_API ATidesCombatGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	ATidesCombatGameMode();

protected:
	virtual void BeginPlay() override;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "TidesOfIron|UI")
	TSoftClassPtr<UUserWidget> CombatHUDWidgetClass;
};
