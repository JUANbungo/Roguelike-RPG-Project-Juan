#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "System/TidesSaveGame.h"
#include "TidesSaveManager.generated.h"

/**
 * Static Blueprint helpers for the save system. Call from the Shrine commit flow
 * and at room transitions; auto-save policy lives in the callers.
 */
UCLASS()
class TIDESOFIRON_API UTidesSaveManager : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	/** Writes the save object to the given slot; returns false if serialization failed */
	UFUNCTION(BlueprintCallable, Category = "Tides|Save")
	static bool SaveToSlot(UTidesSaveGame* SaveObject, FName SlotName = UTidesSaveGame::DefaultSaveSlot);

	/** Loads the save object from the given slot; returns nullptr when no save exists */
	UFUNCTION(BlueprintCallable, Category = "Tides|Save")
	static UTidesSaveGame* LoadFromSlot(FName SlotName = UTidesSaveGame::DefaultSaveSlot);

	UFUNCTION(BlueprintPure, Category = "Tides|Save")
	static bool DoesSaveExist(FName SlotName = UTidesSaveGame::DefaultSaveSlot);

	UFUNCTION(BlueprintCallable, Category = "Tides|Save")
	static void DeleteSave(FName SlotName = UTidesSaveGame::DefaultSaveSlot);
};
