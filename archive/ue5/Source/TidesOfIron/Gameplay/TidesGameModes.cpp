#include "Gameplay/TidesGameModes.h"
#include "Gameplay/Tides2DCharacter.h"
#include "Player/TidesActionPlayerController.h"
#include "Blueprint/UserWidget.h"
#include "Kismet/GameplayStatics.h"

// ==================== 1. MAIN MENU GAMEMODE ====================
ATidesMenuGameMode::ATidesMenuGameMode()
{
	DefaultPawnClass = nullptr;
	MainMenuWidgetClass = TSoftClassPtr<UUserWidget>(FSoftObjectPath(TEXT("/Game/UI/WBP_MainMenu.WBP_MainMenu_C")));
}

void ATidesMenuGameMode::BeginPlay()
{
	Super::BeginPlay();

	if (APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0))
	{
		if (UClass* WidgetCls = MainMenuWidgetClass.LoadSynchronous())
		{
			if (UUserWidget* MenuWidget = CreateWidget<UUserWidget>(PC, WidgetCls))
			{
				MenuWidget->AddToViewport(10);
			}
		}

		FInputModeUIOnly InputMode;
		InputMode.SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock);
		PC->SetInputMode(InputMode);
		PC->bShowMouseCursor = true;
	}
}

// ==================== 2. CHARACTER CREATOR GAMEMODE ====================
ATidesCreatorGameMode::ATidesCreatorGameMode()
{
	DefaultPawnClass = ATides2DCharacter::StaticClass();
	GuidePortraitWidgetClass = TSoftClassPtr<UUserWidget>(FSoftObjectPath(TEXT("/Game/UI/WBP_GuidePortraitBox.WBP_GuidePortraitBox_C")));
	CharacterCreatorWidgetClass = TSoftClassPtr<UUserWidget>(FSoftObjectPath(TEXT("/Game/UI/WBP_CharacterCreator.WBP_CharacterCreator_C")));
}

void ATidesCreatorGameMode::BeginPlay()
{
	Super::BeginPlay();

	if (APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0))
	{
		if (UClass* CreatorCls = CharacterCreatorWidgetClass.LoadSynchronous())
		{
			if (UUserWidget* CreatorWidget = CreateWidget<UUserWidget>(PC, CreatorCls))
			{
				CreatorWidget->AddToViewport(5);
			}
		}

		if (UClass* GuideCls = GuidePortraitWidgetClass.LoadSynchronous())
		{
			if (UUserWidget* GuideWidget = CreateWidget<UUserWidget>(PC, GuideCls))
			{
				GuideWidget->AddToViewport(10);
			}
		}

		FInputModeGameAndUI InputMode;
		PC->SetInputMode(InputMode);
		PC->bShowMouseCursor = true;
	}
}

// ==================== 3. COMBAT TEST ARENA GAMEMODE ====================
ATidesCombatGameMode::ATidesCombatGameMode()
{
	DefaultPawnClass = ATides2DCharacter::StaticClass();
	PlayerControllerClass = ATidesActionPlayerController::StaticClass();
	CombatHUDWidgetClass = TSoftClassPtr<UUserWidget>(FSoftObjectPath(TEXT("/Game/UI/WBP_ActionCombatHUD.WBP_ActionCombatHUD_C")));
}

void ATidesCombatGameMode::BeginPlay()
{
	Super::BeginPlay();

	if (APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0))
	{
		if (UClass* HUDCls = CombatHUDWidgetClass.LoadSynchronous())
		{
			if (UUserWidget* HUDWidget = CreateWidget<UUserWidget>(PC, HUDCls))
			{
				HUDWidget->AddToViewport(5);
			}
		}
	}
}
