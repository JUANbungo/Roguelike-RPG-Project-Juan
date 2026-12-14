#include "Player/TidesActionPlayerController.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "GameFramework/Pawn.h"
#include "AbilitySystemInterface.h"
#include "AbilitySystemComponent.h"
#include "Gameplay/LineagePlannerComponent.h"

ATidesActionPlayerController::ATidesActionPlayerController()
{
	// Pre-populate default slot tags for keys 1 through 9
	for (int32 i = 1; i <= 9; ++i)
	{
		const FString TagStr = FString::Printf(TEXT("Ability.Hotbar.Slot%d"), i);
		HotbarSlotAbilityTags.Add(FGameplayTag::RequestGameplayTag(FName(*TagStr), false));
	}
}

void ATidesActionPlayerController::BeginPlay()
{
	Super::BeginPlay();

	if (UEnhancedInputLocalPlayerSubsystem* Subsystem =
		ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(GetLocalPlayer()))
	{
		if (DefaultCombatMappingContext)
		{
			Subsystem->AddMappingContext(DefaultCombatMappingContext, 0);
		}
	}

	// Lock mouse to game viewport for third-person action combat
	FInputModeGameOnly InputMode;
	SetInputMode(InputMode);
	bShowMouseCursor = false;
}

void ATidesActionPlayerController::SetupInputComponent()
{
	Super::SetupInputComponent();

	UEnhancedInputComponent* EnhancedInput = CastChecked<UEnhancedInputComponent>(InputComponent);

	// WASD Movement & Mouse Look
	if (IA_MoveWASD)
	{
		EnhancedInput->BindAction(IA_MoveWASD, ETriggerEvent::Triggered, this, &ATidesActionPlayerController::HandleMoveWASD);
	}
	if (IA_LookMouse)
	{
		EnhancedInput->BindAction(IA_LookMouse, ETriggerEvent::Triggered, this, &ATidesActionPlayerController::HandleLookMouse);
	}

	// Left Click Normal Attack & Right Click Heavy Attack
	if (IA_NormalAttack_LMB)
	{
		EnhancedInput->BindAction(IA_NormalAttack_LMB, ETriggerEvent::Started, this, &ATidesActionPlayerController::HandleNormalAttackLMB);
	}
	if (IA_HeavyAttack_RMB)
	{
		EnhancedInput->BindAction(IA_HeavyAttack_RMB, ETriggerEvent::Started, this, &ATidesActionPlayerController::HandleHeavyAttackRMBStarted);
		EnhancedInput->BindAction(IA_HeavyAttack_RMB, ETriggerEvent::Completed, this, &ATidesActionPlayerController::HandleHeavyAttackRMBReleased);
	}

	// Weapon Swap (Q)
	if (IA_SwapWeapon_Q)
	{
		EnhancedInput->BindAction(IA_SwapWeapon_Q, ETriggerEvent::Started, this, &ATidesActionPlayerController::HandleWeaponSwapQ);
	}

	// Keys 1 to 9 Skill Hotbar
	for (int32 SlotIdx = 0; SlotIdx < IA_HotbarSlots_1_To_9.Num(); ++SlotIdx)
	{
		if (IA_HotbarSlots_1_To_9[SlotIdx])
		{
			EnhancedInput->BindAction(
				IA_HotbarSlots_1_To_9[SlotIdx],
				ETriggerEvent::Started,
				this,
				&ATidesActionPlayerController::ActivateHotbarSlot,
				SlotIdx
			);
		}
	}
}

void ATidesActionPlayerController::HandleMoveWASD(const FInputActionValue& Value)
{
	const FVector2D MovementVector = Value.Get<FVector2D>();
	if (APawn* ControlledPawn = GetPawn())
	{
		const FRotator YawRotation(0.0f, GetControlRotation().Yaw, 0.0f);
		const FVector ForwardDir = FRotationMatrix(YawRotation).GetUnitAxis(EAxis::X);
		const FVector RightDir = FRotationMatrix(YawRotation).GetUnitAxis(EAxis::Y);

		ControlledPawn->AddMovementInput(ForwardDir, MovementVector.Y);
		ControlledPawn->AddMovementInput(RightDir, MovementVector.X);
	}
}

void ATidesActionPlayerController::HandleLookMouse(const FInputActionValue& Value)
{
	const FVector2D LookAxis = Value.Get<FVector2D>();
	AddYawInput(LookAxis.X);
	AddPitchInput(LookAxis.Y);
}

void ATidesActionPlayerController::HandleNormalAttackLMB()
{
	if (UAbilitySystemComponent* ASC = GetPlayerASC())
	{
		const FGameplayTag NormalAttackTag = FGameplayTag::RequestGameplayTag(FName("Ability.Attack.Normal"), false);
		ASC->TryActivateAbilitiesByTag(FGameplayTagContainer(NormalAttackTag));
	}
}

void ATidesActionPlayerController::HandleHeavyAttackRMBStarted()
{
	if (UAbilitySystemComponent* ASC = GetPlayerASC())
	{
		const FGameplayTag HeavyChargeTag = FGameplayTag::RequestGameplayTag(FName("Ability.Attack.HeavyCharge"), false);
		ASC->TryActivateAbilitiesByTag(FGameplayTagContainer(HeavyChargeTag));
	}
}

void ATidesActionPlayerController::HandleHeavyAttackRMBReleased()
{
	if (UAbilitySystemComponent* ASC = GetPlayerASC())
	{
		const FGameplayTag HeavyReleaseTag = FGameplayTag::RequestGameplayTag(FName("Input.HeavyAttack.Released"), false);
		ASC->AddLooseGameplayTag(HeavyReleaseTag);
		ASC->RemoveLooseGameplayTag(HeavyReleaseTag);
	}
}

void ATidesActionPlayerController::HandleWeaponSwapQ()
{
	if (ULineagePlannerComponent* LineageComp = GetLineagePlanner())
	{
		LineageComp->SwapActiveWeapon();
	}
}

void ATidesActionPlayerController::ActivateHotbarSlot(int32 SlotIndex)
{
	if (!HotbarSlotAbilityTags.IsValidIndex(SlotIndex))
	{
		return;
	}

	if (UAbilitySystemComponent* ASC = GetPlayerASC())
	{
		const FGameplayTag TargetSlotTag = HotbarSlotAbilityTags[SlotIndex];
		if (TargetSlotTag.IsValid())
		{
			ASC->TryActivateAbilitiesByTag(FGameplayTagContainer(TargetSlotTag));
		}
	}
}

UAbilitySystemComponent* ATidesActionPlayerController::GetPlayerASC() const
{
	if (APawn* ControlledPawn = GetPawn())
	{
		if (const IAbilitySystemInterface* ASI = Cast<IAbilitySystemInterface>(ControlledPawn))
		{
			return ASI->GetAbilitySystemComponent();
		}
	}
	return nullptr;
}

ULineagePlannerComponent* ATidesActionPlayerController::GetLineagePlanner() const
{
	if (APawn* ControlledPawn = GetPawn())
	{
		return ControlledPawn->FindComponentByClass<ULineagePlannerComponent>();
	}
	return nullptr;
}
