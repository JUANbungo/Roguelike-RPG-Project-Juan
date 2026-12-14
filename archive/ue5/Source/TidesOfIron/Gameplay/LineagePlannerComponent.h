#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "GameplayTagContainer.h"
#include "UI/CombatSkillSlotWidget.h"
#include "LineagePlannerComponent.generated.h"

class UAbilitySystemComponent;
class UGameplayEffect;
class UTurnManagerComponent;

USTRUCT(BlueprintType)
struct FWeaponPenaltyModifiers
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	EWeaponAffinityMatch AffinityTier = EWeaponAffinityMatch::Native;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	float DamageMultiplier = 1.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	float ResourceCostMultiplier = 1.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	int32 ExtraCooldown = 0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	bool bDisableThresholds = false;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	float BacklashChance = 0.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	bool bTriggersCorruptedHybrid = false;
};

USTRUCT(BlueprintType)
struct FBuildPreviewState
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	int32 PendingMight = 10;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	int32 PendingAgility = 10;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	int32 PendingSpirit = 10;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	int32 PendingResolve = 10;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	int32 UnspentPoints = 0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	TArray<FName> SelectedJobNodeIDs;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	bool bIsHybridPath = false;
};

UENUM(BlueprintType)
enum class EGuideStaffReaction : uint8
{
	Idle,
	EmberGlow,
	VioletWarning
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnActiveWeaponSwapped, FGameplayTag, NewActiveWeaponTag, FGameplayTag, HolsteredWeaponTag);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnBacklashTriggered, float, SelfDamageDealt, FName, CorruptedEffectID);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnPreviewStateChanged, const FBuildPreviewState&, UpdatedPreview);

DECLARE_DYNAMIC_MULTICAST_DELEGATE_ThreeParams(
	FOnGuideDialogueTriggered,
	FName, TriggerID,
	EGuideStaffReaction, StaffReaction,
	FGameplayTag, OffendingWeaponTag
);

UCLASS(ClassGroup=(Custom), meta=(BlueprintSpawnableComponent))
class TIDESOFIRON_API ULineagePlannerComponent : public UActorComponent
{
	GENERATED_BODY()

public:
	ULineagePlannerComponent();

	/** Evaluates weapon vs. skill affinity and returns exact combat penalties & backlash chance */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Weapons")
	FWeaponPenaltyModifiers EvaluateWeaponCompatibility(
		const FGameplayTag& NativeSkillWeaponTag,
		const FGameplayTag& EquippedWeaponTag
	) const;

	/** Swaps Primary and Holstered weapons in combat and notifies HUD */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Weapons")
	void SwapActiveWeapon();

	/** Rolls backlash chance when casting a Foreign/Heretical weapon combination */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Combat")
	bool TryTriggerBacklashAndCorruption(
		UAbilitySystemComponent* ASC,
		const FWeaponPenaltyModifiers& PenaltyInfo,
		float MaxPlayerHP,
		FName CorruptedEffectID
	);

	/** Applies soft diminishing returns above 50 stat points and enforces Pure (80) vs Hybrid (65) cap */
	UFUNCTION(BlueprintPure, Category = "Lineage|Stats")
	float CalculateEffectiveStat(int32 RawStatPoints, bool bHybridPath) const;

	/** Modifies pending stat allocation in Shrine UI preview */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Shrine")
	bool ModifyPreviewStat(FName StatName, int32 Delta);

	/** Toggles a SEA or Occidental job node and recalculates Pure vs Hybrid status */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Shrine")
	void TogglePreviewJobNode(FName NodeID, FName LineageOrigin);

	/** Evaluates weapon affinity and triggers Juan Bungo's warning if cooldown/novelty rules allow */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Guide")
	FWeaponPenaltyModifiers EvaluateAndNotifyShrineCompatibility(
		const FGameplayTag& NativeSkillWeaponTag,
		const FGameplayTag& EquippedWeaponTag,
		bool bIsInCombat = false
	);

	/** Call at the start of each player turn in your TurnManager to tick down dialogue cooldowns */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Combat")
	void AdvanceCombatTurn();

	/** Resets combat turn counters at encounter start/end */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Combat")
	void ResetCombatDialogueCooldown();

	/** Subscribes the dialogue throttle to a turn manager: player turn start ticks the counter, combat end resets it */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Combat")
	void BindToTurnManager(UTurnManagerComponent* TurnManager);

	/** Skill tag used as the affinity reference when SwapActiveWeapon auto-notifies the guide */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Weapons")
	void SetReferenceSkillTag(const FGameplayTag& SkillTag) { ReferenceSkillTag = SkillTag; }

	/** Call when player commits 3+ consecutive tiers in one SEA lineage */
	UFUNCTION(BlueprintCallable, Category = "Lineage|Guide")
	void NotifyPureLineageCommitted(FName LineageOrigin);

	UFUNCTION(BlueprintPure, Category = "Lineage|Weapons")
	FGameplayTag GetActiveWeaponTag() const { return PrimaryWeaponTag; }

	UFUNCTION(BlueprintPure, Category = "Lineage|Weapons")
	FGameplayTag GetHolsteredWeaponTag() const { return HolsteredWeaponTag; }

	UPROPERTY(BlueprintAssignable, Category = "Lineage|Events")
	FOnActiveWeaponSwapped OnActiveWeaponSwapped;

	UPROPERTY(BlueprintAssignable, Category = "Lineage|Events")
	FOnBacklashTriggered OnBacklashTriggered;

	UPROPERTY(BlueprintAssignable, Category = "Lineage|Events")
	FOnPreviewStateChanged OnPreviewStateChanged;

	UPROPERTY(BlueprintAssignable, Category = "Lineage|Events")
	FOnGuideDialogueTriggered OnGuideDialogueTriggered;

protected:
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Lineage|Weapons")
	FGameplayTag PrimaryWeaponTag;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Lineage|Weapons")
	FGameplayTag HolsteredWeaponTag;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Lineage|Shrine")
	FBuildPreviewState CurrentPreview;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Lineage|Shrine")
	TMap<FName, FName> NodeLineageOrigins;

protected:
	/** Minimum combat turns required before Juan Bungo repeats a foreign weapon warning */
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Lineage|Guide")
	int32 WarningCooldownTurns = 3;

	/** Tracks turns elapsed since last WARNING_FOREIGN_WEAPON broadcast (initialized >= cooldown so first swap fires) */
	UPROPERTY(VisibleInstanceOnly, BlueprintReadOnly, Category = "Lineage|Guide")
	int32 TurnsSinceLastWarning = 99;

	/** Tracks last warned foreign weapon tag for Shrine out-of-combat browsing */
	FGameplayTag LastWarnedForeignWeaponTag;

private:
	void HandlePlayerTurnStarted(int32 RoundNumber);
	void HandleCombatEnded(int32 TotalRounds, bool bPlayerVictorious);

	TWeakObjectPtr<UTurnManagerComponent> CachedTurnManager;

	/** Reference skill tag for swap-time affinity auto-evaluation */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Lineage|Guide", meta = (AllowPrivateAccess = "true"))
	FGameplayTag ReferenceSkillTag;

	/** When true, SwapActiveWeapon re-runs affinity evaluation and may trigger guide warnings */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Lineage|Guide", meta = (AllowPrivateAccess = "true"))
	bool bAutoNotifyGuideOnSwap = true;

	/** Live combat flag maintained by the bound turn manager (or set manually in BP) */
	UPROPERTY(VisibleInstanceOnly, BlueprintReadOnly, Category = "Lineage|Combat", meta = (AllowPrivateAccess = "true"))
	bool bCurrentlyInCombat = false;
};
