#include "UI/CombatHUDWidget.h"
#include "UI/BacklashRiskWidget.h"
#include "UI/EnemyIntentStatusWidget.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Gameplay/LineagePlannerComponent.h"

bool UCombatHUDWidget::BindCombatUI(ULineagePlannerComponent* Planner, const FGameplayTag& ReferenceSkillTag)
{
	if (!Planner || !BacklashRisk)
	{
		return false;
	}

	BacklashRisk->BindToLineageComponent(Planner, ReferenceSkillTag);
	return true;
}

bool UCombatHUDWidget::BindCombatUIFromWorld(const FGameplayTag& ReferenceSkillTag)
{
	if (!GetWorld())
	{
		return false;
	}

	for (TActorIterator<AActor> It(GetWorld()); It; ++It)
	{
		if (ULineagePlannerComponent* Comp = It->FindComponentByClass<ULineagePlannerComponent>())
		{
			return BindCombatUI(Comp, ReferenceSkillTag);
		}
	}

	return false;
}

void UCombatHUDWidget::UpdateEnemyIntent(float CurrentHP, float MaxHP, float CurrentArmor, float MaxArmor, const FEnemyTurnIntent& Intent, UTexture2D* IntentIcon)
{
	if (EnemyIntent)
	{
		EnemyIntent->UpdateEnemyVitals(CurrentHP, MaxHP, CurrentArmor, MaxArmor);
		EnemyIntent->SetNextTurnIntent(Intent, IntentIcon);
	}
}

void UCombatHUDWidget::RefreshComboReaction(const FGameplayTagContainer& ActiveEnemyStatuses, const FGameplayTag& PlayerWeaponElement)
{
	if (EnemyIntent)
	{
		EnemyIntent->RefreshComboReactionIndicator(ActiveEnemyStatuses, PlayerWeaponElement);
	}
}
