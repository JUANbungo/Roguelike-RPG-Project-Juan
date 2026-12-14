#pragma once

#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "Gameplay/CharacterAppearanceComponent.h"
#include "TidesSaveGame.generated.h"

/**
 * Persistent player progress: appearance, lineage build, stats, weapons, run state.
 * Written/read through UTidesSaveManager using the slot name below.
 */
UCLASS()
class TIDESOFIRON_API UTidesSaveGame : public USaveGame
{
	GENERATED_BODY()

public:
	static const FName DefaultSaveSlot;

	/** Character identity (binds EditableTextBox_CharacterName in WBP_CharacterCreator) */
	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Identity")
	FString CharacterName;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Identity")
	FCharacterAppearanceData Appearance;

	/** Lineage build */
	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Lineage")
	TArray<FName> SelectedJobNodeIDs;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Lineage")
	bool bIsHybridPath = false;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Lineage")
	int32 UnspentPoints = 0;

	/** Raw stat allocation (pre-diminishing-returns) */
	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Stats")
	int32 Might = 10;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Stats")
	int32 Agility = 10;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Stats")
	int32 Spirit = 10;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Stats")
	int32 Resolve = 10;

	/** Weapon loadout as tag strings */
	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Loadout")
	FString PrimaryWeaponTag;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Loadout")
	FString HolsteredWeaponTag;

	/** Roguelike run state */
	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Run")
	int32 CurrentAct = 1;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Run")
	int32 CurrentRoomDepth = 0;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Run")
	int32 RunSeed = 0;

	UPROPERTY(VisibleAnywhere, Category = "Tides|Save|Run")
	FDateTime SavedAtUtc;
};
