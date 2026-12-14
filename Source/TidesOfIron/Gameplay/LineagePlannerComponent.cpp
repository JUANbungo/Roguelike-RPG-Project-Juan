#include "Gameplay/LineagePlannerComponent.h"
#include "AbilitySystemComponent.h"
#include "Gameplay/CoreRPGAttributeSet.h"
#include "Gameplay/TurnManagerComponent.h"

ULineagePlannerComponent::ULineagePlannerComponent()
{
	PrimaryComponentTick.bCanEverTick = false;
	PrimaryWeaponTag = FGameplayTag::RequestGameplayTag(FName("Weapon.Type.SEA.Blade.Keris"), false);
	HolsteredWeaponTag = FGameplayTag::RequestGameplayTag(FName("Weapon.Type.Occidental.Firearm.Revolver"), false);
}

FWeaponPenaltyModifiers ULineagePlannerComponent::EvaluateWeaponCompatibility(
	const FGameplayTag& NativeSkillWeaponTag,
	const FGameplayTag& EquippedWeaponTag) const
{
	FWeaponPenaltyModifiers Result;

	// 1. Native Match: Exact tag match
	if (!NativeSkillWeaponTag.IsValid() || NativeSkillWeaponTag.MatchesTagExact(EquippedWeaponTag))
	{
		Result.AffinityTier = EWeaponAffinityMatch::Native;
		Result.DamageMultiplier = 1.0f;
		Result.ResourceCostMultiplier = 1.0f;
		Result.ExtraCooldown = 0;
		Result.bDisableThresholds = false;
		Result.BacklashChance = 0.0f;
		Result.bTriggersCorruptedHybrid = false;
		return Result;
	}

	const FGameplayTag SEARoot = FGameplayTag::RequestGameplayTag(FName("Weapon.Type.SEA"), false);
	const FGameplayTag OccidentalRoot = FGameplayTag::RequestGameplayTag(FName("Weapon.Type.Occidental"), false);

	const bool bSkillIsSEA = NativeSkillWeaponTag.MatchesTag(SEARoot);
	const bool bWeaponIsSEA = EquippedWeaponTag.MatchesTag(SEARoot);

	// 2. Foreign / Heretical: SEA skill with Euro-American weapon (or vice versa)
	if (bSkillIsSEA != bWeaponIsSEA)
	{
		Result.AffinityTier = EWeaponAffinityMatch::ForeignHeretical;
		Result.DamageMultiplier = 0.50f;
		Result.ResourceCostMultiplier = 1.50f;
		Result.ExtraCooldown = 2;
		Result.bDisableThresholds = true;
		Result.BacklashChance = 0.25f;
		Result.bTriggersCorruptedHybrid = true;
		return Result;
	}

	// 3. Regional Cousin: Shares parent weapon family (e.g., Weapon.Type.SEA.Blade.Kris vs Weapon.Type.SEA.Blade.Barong)
	if (NativeSkillWeaponTag.RequestDirectParent() == EquippedWeaponTag.RequestDirectParent())
	{
		Result.AffinityTier = EWeaponAffinityMatch::RegionalCousin;
		Result.DamageMultiplier = 0.85f;
		Result.ResourceCostMultiplier = 1.15f;
		Result.ExtraCooldown = 0;
		Result.bDisableThresholds = false;
		Result.BacklashChance = 0.0f;
		Result.bTriggersCorruptedHybrid = false;
		return Result;
	}

	// 4. Cross-Discipline: Same faction, different weapon family (e.g., Blowgun on Lantaka skill)
	Result.AffinityTier = EWeaponAffinityMatch::CrossDiscipline;
	Result.DamageMultiplier = 0.65f;
	Result.ResourceCostMultiplier = 1.30f;
	Result.ExtraCooldown = 1;
	Result.bDisableThresholds = true;
	Result.BacklashChance = 0.05f;
	Result.bTriggersCorruptedHybrid = false;
	return Result;
}

void ULineagePlannerComponent::SwapActiveWeapon()
{
	if (!HolsteredWeaponTag.IsValid())
	{
		return;
	}

	const FGameplayTag PreviousPrimary = PrimaryWeaponTag;
	PrimaryWeaponTag = HolsteredWeaponTag;
	HolsteredWeaponTag = PreviousPrimary;

	OnActiveWeaponSwapped.Broadcast(PrimaryWeaponTag, HolsteredWeaponTag);

	// Auto-evaluate affinity for the reference skill so Juan Bungo reacts to swaps
	// (throttled by turn cooldown in combat, once per foreign weapon in Shrine)
	if (bAutoNotifyGuideOnSwap && ReferenceSkillTag.IsValid())
	{
		EvaluateAndNotifyShrineCompatibility(ReferenceSkillTag, PrimaryWeaponTag, bCurrentlyInCombat);
	}
}

void ULineagePlannerComponent::BindToTurnManager(UTurnManagerComponent* TurnManager)
{
	if (CachedTurnManager.IsValid())
	{
		CachedTurnManager->OnPlayerTurnStarted.RemoveDynamic(this, &ULineagePlannerComponent::HandlePlayerTurnStarted);
		CachedTurnManager->OnCombatEnded.RemoveDynamic(this, &ULineagePlannerComponent::HandleCombatEnded);
	}

	CachedTurnManager = TurnManager;

	if (CachedTurnManager.IsValid())
	{
		CachedTurnManager->OnPlayerTurnStarted.AddDynamic(this, &ULineagePlannerComponent::HandlePlayerTurnStarted);
		CachedTurnManager->OnCombatEnded.AddDynamic(this, &ULineagePlannerComponent::HandleCombatEnded);
	}
}

void ULineagePlannerComponent::HandlePlayerTurnStarted(int32 RoundNumber)
{
	bCurrentlyInCombat = true;
	AdvanceCombatTurn();
}

void ULineagePlannerComponent::HandleCombatEnded(int32 TotalRounds, bool bPlayerVictorious)
{
	bCurrentlyInCombat = false;
	ResetCombatDialogueCooldown();
}

bool ULineagePlannerComponent::TryTriggerBacklashAndCorruption(
	UAbilitySystemComponent* ASC,
	const FWeaponPenaltyModifiers& PenaltyInfo,
	float MaxPlayerHP,
	FName CorruptedEffectID)
{
	if (PenaltyInfo.BacklashChance <= 0.0f)
	{
		return false;
	}

	const float Roll = FMath::FRand();
	if (Roll <= PenaltyInfo.BacklashChance)
	{
		// Deal 12% Max HP unstable backlash damage
		const float SelfDamage = FMath::Max(1.0f, MaxPlayerHP * 0.12f);

		if (ASC)
		{
			const float CurrentHP = ASC->GetNumericAttribute(UCoreRPGAttributeSet::GetHealthAttribute());
			ASC->SetNumericAttributeBase(UCoreRPGAttributeSet::GetHealthAttribute(), FMath::Max(1.0f, CurrentHP - SelfDamage));
		}

		OnBacklashTriggered.Broadcast(SelfDamage, CorruptedEffectID);
		return true;
	}

	return false;
}

float ULineagePlannerComponent::CalculateEffectiveStat(int32 RawStatPoints, bool bHybridPath) const
{
	const int32 HardCap = bHybridPath ? 65 : 80;
	const float ClampedStat = static_cast<float>(FMath::Clamp(RawStatPoints, 0, HardCap));

	if (ClampedStat <= 50.0f)
	{
		return ClampedStat;
	}

	return 50.0f + FMath::Pow(ClampedStat - 50.0f, 0.78f) * 2.2f;
}

bool ULineagePlannerComponent::ModifyPreviewStat(FName StatName, int32 Delta)
{
	const int32 MaxStatCap = CurrentPreview.bIsHybridPath ? 65 : 80;

	if (Delta > 0 && CurrentPreview.UnspentPoints < Delta)
	{
		return false;
	}

	int32* TargetStat = nullptr;
	if (StatName == "STR") TargetStat = &CurrentPreview.PendingMight;
	else if (StatName == "AGI") TargetStat = &CurrentPreview.PendingAgility;
	else if (StatName == "SPI") TargetStat = &CurrentPreview.PendingSpirit;
	else if (StatName == "RES") TargetStat = &CurrentPreview.PendingResolve;

	if (!TargetStat)
	{
		return false;
	}

	const int32 NewVal = *TargetStat + Delta;
	if (NewVal < 10 || NewVal > MaxStatCap)
	{
		return false;
	}

	*TargetStat = NewVal;
	CurrentPreview.UnspentPoints -= Delta;
	OnPreviewStateChanged.Broadcast(CurrentPreview);
	return true;
}

void ULineagePlannerComponent::TogglePreviewJobNode(FName NodeID, FName LineageOrigin)
{
	if (CurrentPreview.SelectedJobNodeIDs.Contains(NodeID))
	{
		CurrentPreview.SelectedJobNodeIDs.Remove(NodeID);
		NodeLineageOrigins.Remove(NodeID);
	}
	else
	{
		CurrentPreview.SelectedJobNodeIDs.Add(NodeID);
		NodeLineageOrigins.Add(NodeID, LineageOrigin);
	}

	// Detect if 2+ distinct SEA/Occidental lineages are mixed
	TSet<FName> DistinctOrigins;
	for (const auto& Pair : NodeLineageOrigins)
	{
		DistinctOrigins.Add(Pair.Value);
	}

	CurrentPreview.bIsHybridPath = (DistinctOrigins.Num() > 1);

	// Refund any stats exceeding the 65 Hybrid cap
	if (CurrentPreview.bIsHybridPath)
	{
		auto ClampAndRefund = [this](int32& StatVal)
		{
			if (StatVal > 65)
			{
				CurrentPreview.UnspentPoints += (StatVal - 65);
				StatVal = 65;
			}
		};
		ClampAndRefund(CurrentPreview.PendingMight);
		ClampAndRefund(CurrentPreview.PendingAgility);
		ClampAndRefund(CurrentPreview.PendingSpirit);
		ClampAndRefund(CurrentPreview.PendingResolve);
	}

	OnPreviewStateChanged.Broadcast(CurrentPreview);
}

FWeaponPenaltyModifiers ULineagePlannerComponent::EvaluateAndNotifyShrineCompatibility(
	const FGameplayTag& NativeSkillWeaponTag,
	const FGameplayTag& EquippedWeaponTag,
	bool bIsInCombat)
{
	const FWeaponPenaltyModifiers Modifiers = EvaluateWeaponCompatibility(NativeSkillWeaponTag, EquippedWeaponTag);

	if (Modifiers.AffinityTier == EWeaponAffinityMatch::ForeignHeretical)
	{
		bool bShouldBroadcastWarning = false;

		if (bIsInCombat)
		{
			// In combat: throttle by turn count regardless of which foreign weapon was swapped in
			if (TurnsSinceLastWarning >= WarningCooldownTurns)
			{
				bShouldBroadcastWarning = true;
				TurnsSinceLastWarning = 0;
				LastWarnedForeignWeaponTag = EquippedWeaponTag;
			}
		}
		else
		{
			// In Shrine preview: warn once per distinct foreign weapon tag tested
			if (LastWarnedForeignWeaponTag != EquippedWeaponTag)
			{
				bShouldBroadcastWarning = true;
				LastWarnedForeignWeaponTag = EquippedWeaponTag;
			}
		}

		if (bShouldBroadcastWarning)
		{
			OnGuideDialogueTriggered.Broadcast(
				FName("WARNING_FOREIGN_WEAPON"),
				EGuideStaffReaction::VioletWarning,
				EquippedWeaponTag
			);
		}
	}
	else if (!bIsInCombat && Modifiers.AffinityTier == EWeaponAffinityMatch::Native)
	{
		// In Shrine preview, returning to a native weapon resets tag memory so re-testing warns again
		LastWarnedForeignWeaponTag = FGameplayTag::EmptyTag;
	}

	return Modifiers;
}

void ULineagePlannerComponent::NotifyPureLineageCommitted(FName LineageOrigin)
{
	if (!CurrentPreview.bIsHybridPath && CurrentPreview.SelectedJobNodeIDs.Num() >= 3)
	{
		OnGuideDialogueTriggered.Broadcast(
			FName("PRAISE_PURE_LINEAGE"),
			EGuideStaffReaction::EmberGlow,
			FGameplayTag::EmptyTag
		);
	}
}

void ULineagePlannerComponent::AdvanceCombatTurn()
{
	++TurnsSinceLastWarning;
}

void ULineagePlannerComponent::ResetCombatDialogueCooldown()
{
	TurnsSinceLastWarning = WarningCooldownTurns;
	LastWarnedForeignWeaponTag = FGameplayTag::EmptyTag;
}
