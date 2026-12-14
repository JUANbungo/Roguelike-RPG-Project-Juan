#pragma once

#include "CoreMinimal.h"
#include "GameFramework/PlayerController.h"
#include "InputActionValue.h"
#include "GameplayTagContainer.h"
#include "TidesActionPlayerController.generated.h"

class UInputMappingContext;
class UInputAction;
class UAbilitySystemComponent;
class ULineagePlannerComponent;

UCLASS()
class TIDESOFIRON_API ATidesActionPlayerController : public APlayerController
{
	GENERATED_BODY()

public:
	ATidesActionPlayerController();

protected:
	virtual void BeginPlay() override;
	virtual void SetupInputComponent() override;

	// --- Movement & Camera ---
	void HandleMoveWASD(const FInputActionValue& Value);
	void HandleLookMouse(const FInputActionValue& Value);

	// --- Mouse Combat ---
	void HandleNormalAttackLMB();
	void HandleHeavyAttackRMBStarted();
	void HandleHeavyAttackRMBReleased();
	void HandleWeaponSwapQ();

	// --- 1-9 Skill Hotbar ---
	void ActivateHotbarSlot(int32 SlotIndex); // 0 to 8 (Keys 1-9)

	// --- Enhanced Input Assets (Assign in BP_TidesPlayerController) ---
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Input|Context")
	TObjectPtr<UInputMappingContext> DefaultCombatMappingContext;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Input|Actions")
	TObjectPtr<UInputAction> IA_MoveWASD;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Input|Actions")
	TObjectPtr<UInputAction> IA_LookMouse;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Input|Actions")
	TObjectPtr<UInputAction> IA_NormalAttack_LMB;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Input|Actions")
	TObjectPtr<UInputAction> IA_HeavyAttack_RMB;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Input|Actions")
	TObjectPtr<UInputAction> IA_SwapWeapon_Q;

	/** Array of 9 InputActions mapped to Keyboard 1 through 9 */
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Input|Hotbar")
	TArray<TObjectPtr<UInputAction>> IA_HotbarSlots_1_To_9;

	/** GameplayTags corresponding to Hotbar Slots 1-9 (e.g., Ability.Hotbar.Slot1 ... Ability.Hotbar.Slot9) */
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Input|Hotbar")
	TArray<FGameplayTag> HotbarSlotAbilityTags;

private:
	UAbilitySystemComponent* GetPlayerASC() const;
	ULineagePlannerComponent* GetLineagePlanner() const;
};
