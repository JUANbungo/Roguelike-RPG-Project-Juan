#include "Gameplay/CoreRPGAttributeSet.h"

UCoreRPGAttributeSet::UCoreRPGAttributeSet()
{
	InitStrength(10.0f);
	InitAgility(10.0f);
	InitSpirit(10.0f);
	InitResolve(10.0f);
	InitMaxHealth(120.0f);
	InitHealth(120.0f);
	InitMaxAether(65.0f);
	InitAether(65.0f);
	InitMaxHeat(100.0f);
	InitHeat(0.0f);
	InitThresholdPotency(1.0f);
}
