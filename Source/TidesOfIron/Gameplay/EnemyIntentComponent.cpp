#include "Gameplay/EnemyIntentComponent.h"

namespace
{
	const FGameplayTag StatusSoaked()
	{
		static const FGameplayTag Tag = FGameplayTag::RequestGameplayTag(FName("Status.Soaked"), false);
		return Tag;
	}
	const FGameplayTag StatusShocked()
	{
		static const FGameplayTag Tag = FGameplayTag::RequestGameplayTag(FName("Status.Shocked"), false);
		return Tag;
	}
	const FGameplayTag StatusCursed()
	{
		static const FGameplayTag Tag = FGameplayTag::RequestGameplayTag(FName("Status.Cursed"), false);
		return Tag;
	}
	const FGameplayTag ElementLightning()
	{
		static const FGameplayTag Tag = FGameplayTag::RequestGameplayTag(FName("Element.Lightning"), false);
		return Tag;
	}
}

UEnemyIntentComponent::UEnemyIntentComponent()
{
	PrimaryComponentTick.bCanEverTick = false;
}

FEnemyTurnIntent UEnemyIntentComponent::BuildNextIntent()
{
	CurrentIntent = RollIntentArchetype();
	OnIntentChanged.Broadcast(CurrentIntent);
	return CurrentIntent;
}

FEnemyTurnIntent UEnemyIntentComponent::RollIntentArchetype()
{
	FEnemyTurnIntent Intent;

	const int32 Roll = FMath::RandRange(1, 100);
	if (Roll <= 55)
	{
		Intent.IntentTypeTag = FGameplayTag::RequestGameplayTag(FName("Ability.Attack.Normal"), false);
		Intent.PredictedDamage = FMath::RandRange(IntentDamageMin, IntentDamageMax);
	}
	else if (Roll <= 85)
	{
		Intent.IntentTypeTag = FGameplayTag::RequestGameplayTag(FName("Ability.Attack.HeavyCharge"), false);
		Intent.PredictedDamage = FMath::RandRange(IntentDamageMin * 2, IntentDamageMax * 2);
	}
	else
	{
		Intent.IntentTypeTag = StatusCursed();
		Intent.PredictedDamage = 0;
		Intent.IncomingElementTag = FGameplayTag::RequestGameplayTag(FName("Element.Curse"), false);
	}

	return Intent;
}

void UEnemyIntentComponent::ApplyStatus(const FGameplayTag& StatusTag, int32 Stacks)
{
	if (!StatusTag.IsValid() || Stacks <= 0 || ImmuneStatuses.HasTagExact(StatusTag))
	{
		return;
	}

	StatusStacks.FindOrAdd(StatusTag) += Stacks;

	if (StatusTag.MatchesTagExact(StatusShocked()) && StatusStacks.Contains(StatusSoaked()))
	{
		// Soaked -> Shocked chain: bonus shock damage
		OnComboChainTriggered.Broadcast(StatusShocked(), 0.45f);
	}
	else if (StatusTag.MatchesTagExact(StatusCursed()))
	{
		// Curse sinks into bones -> Bleed follows curse, always
		const FGameplayTag Bleed = FGameplayTag::RequestGameplayTag(FName("Status.Bleed"), false);
		if (Bleed.IsValid())
		{
			StatusStacks.FindOrAdd(Bleed) += 1;
			OnComboChainTriggered.Broadcast(Bleed, 0.15f);
		}
	}
}

void UEnemyIntentComponent::TickStatusesAtRoundEnd()
{
	for (auto It = StatusStacks.CreateIterator(); It; ++It)
	{
		--It->Value;
		if (It->Value <= 0)
		{
			It.RemoveCurrent();
		}
	}
}

int32 UEnemyIntentComponent::GetStatusStacks(const FGameplayTag& StatusTag) const
{
	const int32* Stacks = StatusStacks.Find(StatusTag);
	return Stacks ? *Stacks : 0;
}

bool UEnemyIntentComponent::IsComboReady(const FGameplayTag& PlayerWeaponElement) const
{
	if (!PlayerWeaponElement.IsValid())
	{
		return false;
	}

	if (PlayerWeaponElement.MatchesTag(ElementLightning()) && StatusStacks.Contains(StatusSoaked()))
	{
		return true;
	}

	return StatusStacks.Num() > 0 && ElementalWeaknesses.HasTag(PlayerWeaponElement);
}
