#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "GameplayTagContainer.h"
#include "UI/EnemyIntentStatusWidget.h"
#include "EnemyIntentComponent.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnIntentChanged, const FEnemyTurnIntent&, NewIntent);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnComboChainTriggered, FGameplayTag, ChainResultStatus, float, BonusDamagePct);

/**
 * Enemy-side brain scaffold for telegraphed intent combat.
 * Tracks elemental status stacks, resolves the combo chain
 * (Soaked -> Shocked -> Cursed -> Bleed/Scorched), and produces the
 * FEnemyTurnIntent that UEnemyIntentStatusWidget displays before acting.
 */
UCLASS(ClassGroup=(Custom), meta=(BlueprintSpawnableComponent))
class TIDESOFIRON_API UEnemyIntentComponent : public UActorComponent
{
	GENERATED_BODY()

public:
	UEnemyIntentComponent();

	/** Re-rolls the enemy's next action from weighted archetypes and broadcasts it */
	UFUNCTION(BlueprintCallable, Category = "Tides|Enemy")
	FEnemyTurnIntent BuildNextIntent();

	/** Adds status stacks (Soaked, Shocked, Cursed, Bleed, Scorched) and evaluates the combo chain */
	UFUNCTION(BlueprintCallable, Category = "Tides|Enemy")
	void ApplyStatus(const FGameplayTag& StatusTag, int32 Stacks = 1);

	/** Decrements all status stacks by one at round end (1-turn natural decay) */
	UFUNCTION(BlueprintCallable, Category = "Tides|Enemy")
	void TickStatusesAtRoundEnd();

	UFUNCTION(BlueprintPure, Category = "Tides|Enemy")
	int32 GetStatusStacks(const FGameplayTag& StatusTag) const;

	/** True when the enemy carries a status that the given player element can chain off of */
	UFUNCTION(BlueprintPure, Category = "Tides|Enemy")
	bool IsComboReady(const FGameplayTag& PlayerWeaponElement) const;

	UFUNCTION(BlueprintPure, Category = "Tides|Enemy")
	const FEnemyTurnIntent& GetCurrentIntent() const { return CurrentIntent; }

	/** Fired by BuildNextIntent; bind the overhead widget here */
	UPROPERTY(BlueprintAssignable, Category = "Tides|Enemy|Events")
	FOnIntentChanged OnIntentChanged;

	/** Fired when an elemental combo chain resolves (e.g., Soaked + Lightning -> Shocked) */
	UPROPERTY(BlueprintAssignable, Category = "Tides|Enemy|Events")
	FOnComboChainTriggered OnComboChainTriggered;

	/** Elemental weaknesses: matched player elements receive bonus damage multiplier */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Enemy|Balance")
	FGameplayTagContainer ElementalWeaknesses;

	/** Elemental resistances: matched player elements deal reduced damage */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Enemy|Balance")
	FGameplayTagContainer ElementalResistances;

	/** Bosses immune to a status (e.g., Bakunawa ignores Bleed) never gain its stacks */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Enemy|Balance")
	FGameplayTagContainer ImmuneStatuses;

	/** Predicted damage range for the telegraphed intent */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Enemy|Balance")
	int32 IntentDamageMin = 8;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Enemy|Balance")
	int32 IntentDamageMax = 18;

private:
	FEnemyTurnIntent RollIntentArchetype();

	UPROPERTY(VisibleInstanceOnly, BlueprintReadOnly, Category = "Tides|Enemy", meta = (AllowPrivateAccess = "true"))
	FEnemyTurnIntent CurrentIntent;

	/** Live status stack counts keyed by status tag */
	TMap<FGameplayTag, int32> StatusStacks;
};
