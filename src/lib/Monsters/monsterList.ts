import type { Monster } from '$lib/Models/MonsterModel.js';

export type MonsterTier = {
	tier: number;
	monsters: Monster[];
};

export const monsterTiers: MonsterTier[] = [
	{
		tier: 1,
		monsters: [
			{
				name: 'Fire Slime',
				element: 'Fire',
				attack: 2,
				defense: 1,
				ability: 'Burn',
				health: 5,
				imageUrl: '/MonsterImages/1-RedSlime.png',
				magic: 1,
				rewardGold: 10
			},
			{
				name: 'Stun Slime',
				element: 'Stun',
				attack: 1,
				defense: 1,
				ability: 'Stun',
				health: 4,
				imageUrl: '/MonsterImages/2-OrangeSlime.png',
				magic: 1,
				rewardGold: 10
			},
			{
				name: 'Lightning Slime',
				element: 'Lightning',
				attack: 1,
				defense: 1,
				ability: 'Shock',
				health: 6,
				imageUrl: '/MonsterImages/3-YellowSlime.png',
				magic: 1,
				rewardGold: 10
			},
			{
				name: 'Poison Slime',
				element: 'Poison',
				attack: 1,
				defense: 1,
				ability: 'Poison',
				health: 5,
				imageUrl: '/MonsterImages/4-GreenSlime.png',
				magic: 2,
				rewardGold: 10
			},
			{
				name: 'Ice Slime',
				element: 'Ice',
				attack: 1,
				defense: 2,
				ability: 'Freeze',
				health: 5,
				imageUrl: '/MonsterImages/5-BlueSlime.png',
				magic: 2,
				rewardGold: 10
			},
			{
				name: 'Fire Goblin',
				element: 'Fire',
				attack: 2,
				defense: 1,
				ability: 'Burn',
				health: 6,
				imageUrl: '/MonsterImages/7-RedGoblin.png',
				magic: 1,
				rewardGold: 11
			},
			{
				name: 'Stun Goblin',
				element: 'Stun',
				attack: 1,
				defense: 1,
				ability: 'Stun',
				health: 5,
				imageUrl: '/MonsterImages/8-OrangeGoblin.png',
				magic: 2,
				rewardGold: 11
			},
			{
				name: 'Lightning Goblin',
				element: 'Lightning',
				attack: 2,
				defense: 1,
				ability: 'Shock',
				health: 6,
				imageUrl: '/MonsterImages/9-YellowGoblin.png',
				magic: 3,
				rewardGold: 11
			},
			{
				name: 'Poison Goblin',
				element: 'Poison',
				attack: 1,
				defense: 1,
				ability: 'Poison',
				health: 6,
				imageUrl: '/MonsterImages/10-GreenGoblin.png',
				magic: 3,
				rewardGold: 11
			},
			{
				name: 'Ice Goblin',
				element: 'Ice',
				attack: 1,
				defense: 2,
				ability: 'Freeze',
				health: 5,
				imageUrl: '/MonsterImages/11-BlueGoblin.png',
				magic: 3,
				rewardGold: 11
			},
			{
				name: 'Fire Rat',
				element: 'Fire',
				attack: 2,
				defense: 1,
				ability: 'Burn',
				health: 4,
				imageUrl: '/MonsterImages/13-RedRat.png',
				magic: 1,
				rewardGold: 12
			},
			{
				name: 'Stun Rat',
				element: 'Stun',
				attack: 1,
				defense: 1,
				ability: 'Stun',
				health: 3,
				imageUrl: '/MonsterImages/14-OrangeRat.png',
				magic: 2,
				rewardGold: 12
			},
			{
				name: 'Lightning Rat',
				element: 'Lightning',
				attack: 2,
				defense: 1,
				ability: 'Shock',
				health: 5,
				imageUrl: '/MonsterImages/15-YellowRat.png',
				magic: 3,
				rewardGold: 12
			},
			{
				name: 'Poison Rat',
				element: 'Poison',
				attack: 1,
				defense: 1,
				ability: 'Poison',
				health: 4,
				imageUrl: '/MonsterImages/16-GreenRat.png',
				magic: 3,
				rewardGold: 12
			},
			{
				name: 'Ice Rat',
				element: 'Ice',
				attack: 1,
				defense: 2,
				ability: 'Freeze',
				health: 4,
				imageUrl: '/MonsterImages/17-BlueRat.png',
				magic: 3,
				rewardGold: 12
			}
		]
	},
	{
		tier: 2,
		monsters: [
			{
				name: 'Critical Slime',
				element: 'None',
				attack: 2,
				defense: 2,
				ability: 'Double-Strike',
				health: 8,
				imageUrl: '/MonsterImages/6-PurpleSlime.png',
				magic: 0,
				rewardGold: 12
			},
			{
				name: 'Critical Goblin',
				element: 'None',
				attack: 2,
				defense: 2,
				ability: 'Double-Strike',
				health: 8,
				imageUrl: '/MonsterImages/12-PurpleGoblin.png',
				magic: 0,
				rewardGold: 12
			},
			{
				name: 'Critical Rat',
				element: 'None',
				attack: 2,
				defense: 2,
				ability: 'Double-Strike',
				health: 8,
				imageUrl: '/MonsterImages/18-PurpleRat.png',
				magic: 0,
				rewardGold: 12
			},
			{
				name: 'Fire Chicken',
				element: 'Fire',
				attack: 4,
				defense: 1,
				ability: 'Burn',
				health: 8,
				imageUrl: '/MonsterImages/25-RedChicken.png',
				magic: 2,
				rewardGold: 13
			},
			{
				name: 'Stun Chicken',
				element: 'Stun',
				attack: 2,
				defense: 2,
				ability: 'Stun',
				health: 7,
				imageUrl: '/MonsterImages/26-OrangeChicken.png',
				magic: 2,
				rewardGold: 13
			},
			{
				name: 'Lightning Chicken',
				element: 'Lightning',
				attack: 3,
				defense: 1,
				ability: 'Shock',
				health: 9,
				imageUrl: '/MonsterImages/27-YellowChicken.png',
				magic: 3,
				rewardGold: 13
			},
			{
				name: 'Poison Chicken',
				element: 'Poison',
				attack: 1,
				defense: 1,
				ability: 'Poison',
				health: 7,
				imageUrl: '/MonsterImages/28-GreenChicken.png',
				magic: 4,
				rewardGold: 13
			},
			{
				name: 'Ice Chicken',
				element: 'Ice',
				attack: 1,
				defense: 3,
				ability: 'Freeze',
				health: 8,
				imageUrl: '/MonsterImages/29-BlueChicken.png',
				magic: 3,
				rewardGold: 13
			},
			{
				name: 'Fire Ant',
				element: 'Fire',
				attack: 5,
				defense: 1,
				ability: 'Burn',
				health: 7,
				imageUrl: '/MonsterImages/73-RedAnt.jpg',
				magic: 2,
				rewardGold: 13
			},
			{
				name: 'Stun Ant',
				element: 'Stun',
				attack: 4,
				defense: 1,
				ability: 'Stun',
				health: 6,
				imageUrl: '/MonsterImages/74-OrangeAnt.jpg',
				magic: 2,
				rewardGold: 13
			},
			{
				name: 'Lightning Ant',
				element: 'Lightning',
				attack: 4,
				defense: 1,
				ability: 'Shock',
				health: 8,
				imageUrl: '/MonsterImages/75-YellowAnt.jpg',
				magic: 3,
				rewardGold: 13
			},
			{
				name: 'Poison Ant',
				element: 'Poison',
				attack: 3,
				defense: 1,
				ability: 'Poison',
				health: 7,
				imageUrl: '/MonsterImages/76-GreenAnt.jpg',
				magic: 4,
				rewardGold: 13
			},
			{
				name: 'Ice Ant',
				element: 'Ice',
				attack: 3,
				defense: 2,
				ability: 'Freeze',
				health: 7,
				imageUrl: '/MonsterImages/77-BlueAnt.jpg',
				magic: 4,
				rewardGold: 13
			}
		]
	},
	{
		tier: 3,
		monsters: [
			{
				name: 'Critical Ant',
				element: 'None',
				attack: 5,
				defense: 3,
				ability: 'Double-Strike',
				health: 10,
				imageUrl: '/MonsterImages/78-PurpleAnt.jpg',
				magic: 0,
				rewardGold: 16
			},
			{
				name: 'Fire Wizard',
				element: 'Fire',
				attack: 5,
				defense: 2,
				ability: 'Burn',
				health: 11,
				imageUrl: '/MonsterImages/19-RedWizard.png',
				magic: 4,
				rewardGold: 17
			},
			{
				name: 'Stun Wizard',
				element: 'Stun',
				attack: 4,
				defense: 3,
				ability: 'Stun',
				health: 10,
				imageUrl: '/MonsterImages/20-OrangeWizard.png',
				magic: 4,
				rewardGold: 17
			},
			{
				name: 'Lightning Wizard',
				element: 'Lightning',
				attack: 5,
				defense: 2,
				ability: 'Shock',
				health: 13,
				imageUrl: '/MonsterImages/21-YellowWizard.png',
				magic: 4,
				rewardGold: 17
			},
			{
				name: 'Poison Wizard',
				element: 'Poison',
				attack: 3,
				defense: 2,
				ability: 'Poison',
				health: 10,
				imageUrl: '/MonsterImages/22-GreenWizard.png',
				magic: 5,
				rewardGold: 17
			},
			{
				name: 'Ice Wizard',
				element: 'Ice',
				attack: 2,
				defense: 4,
				ability: 'Freeze',
				health: 11,
				imageUrl: '/MonsterImages/23-BlueWizard.png',
				magic: 5,
				rewardGold: 17
			},
			{
				name: 'Critical Chicken',
				element: 'None',
				attack: 4,
				defense: 3,
				ability: 'Double-Strike',
				health: 10,
				imageUrl: '/MonsterImages/30-PurpleChicken.png',
				magic: 0,
				rewardGold: 16
			},
			{
				name: 'Fire Spider',
				element: 'Fire',
				attack: 4,
				defense: 2,
				ability: 'Burn',
				health: 10,
				imageUrl: '/MonsterImages/67-RedSpider.jpg',
				magic: 3,
				rewardGold: 17
			},
			{
				name: 'Stun Spider',
				element: 'Stun',
				attack: 4,
				defense: 1,
				ability: 'Stun',
				health: 9,
				imageUrl: '/MonsterImages/68-OrangeSpider.jpg',
				magic: 3,
				rewardGold: 17
			},
			{
				name: 'Lightning Spider',
				element: 'Lightning',
				attack: 4,
				defense: 1,
				ability: 'Shock',
				health: 11,
				imageUrl: '/MonsterImages/69-YellowSpider.jpg',
				magic: 4,
				rewardGold: 17
			},
			{
				name: 'Poison Spider',
				element: 'Poison',
				attack: 3,
				defense: 1,
				ability: 'Poison',
				health: 11,
				imageUrl: '/MonsterImages/70-GreenSpider.jpg',
				magic: 4,
				rewardGold: 17
			},
			{
				name: 'Ice Spider',
				element: 'Ice',
				attack: 2,
				defense: 2,
				ability: 'Freeze',
				health: 11,
				imageUrl: '/MonsterImages/71-BlueSpider.jpg',
				magic: 4,
				rewardGold: 17
			},
			{
				name: 'Fire Frog',
				element: 'Fire',
				attack: 4,
				defense: 3,
				ability: 'Burn',
				health: 11,
				imageUrl: '/MonsterImages/91-RedFrog.jpg',
				magic: 3,
				rewardGold: 17
			},
			{
				name: 'Stun Frog',
				element: 'Stun',
				attack: 4,
				defense: 3,
				ability: 'Stun',
				health: 10,
				imageUrl: '/MonsterImages/92-OrangeFrog.jpg',
				magic: 3,
				rewardGold: 17
			},
			{
				name: 'Lightning Frog',
				element: 'Lightning',
				attack: 4,
				defense: 2,
				ability: 'Shock',
				health: 13,
				imageUrl: '/MonsterImages/93-YellowFrog.jpg',
				magic: 4,
				rewardGold: 17
			},
			{
				name: 'Poison Frog',
				element: 'Poison',
				attack: 3,
				defense: 2,
				ability: 'Poison',
				health: 11,
				imageUrl: '/MonsterImages/94-GreenFrog.jpg',
				magic: 5,
				rewardGold: 17
			},
			{
				name: 'Ice Frog',
				element: 'Ice',
				attack: 2,
				defense: 4,
				ability: 'Freeze',
				health: 11,
				imageUrl: '/MonsterImages/95-BlueFrog.jpg',
				magic: 5,
				rewardGold: 17
			}
		]
	},
	{
		tier: 4,
		monsters: [
			{
				name: 'Critical Frog',
				element: 'None',
				attack: 5,
				defense: 4,
				ability: 'Double-Strike',
				health: 16,
				imageUrl: '/MonsterImages/96-PurpleFrog.jpg',
				magic: 0,
				rewardGold: 22
			},
			{
				name: 'Critical Wizard',
				element: 'None',
				attack: 5,
				defense: 4,
				ability: 'Double-Strike',
				health: 16,
				imageUrl: '/MonsterImages/24-PurpleWizard.png',
				magic: 0,
				rewardGold: 22
			},
			{
				name: 'Fire Orc',
				element: 'Fire',
				attack: 5,
				defense: 2,
				ability: 'Burn',
				health: 20,
				imageUrl: '/MonsterImages/37-RedOrc.png',
				magic: 4,
				rewardGold: 25
			},
			{
				name: 'Stun Orc',
				element: 'Stun',
				attack: 4,
				defense: 3,
				ability: 'Stun',
				health: 19,
				imageUrl: '/MonsterImages/38-OrangeOrc.png',
				magic: 4,
				rewardGold: 25
			},
			{
				name: 'Lightning Orc',
				element: 'Lightning',
				attack: 4,
				defense: 2,
				ability: 'Shock',
				health: 21,
				imageUrl: '/MonsterImages/39-YellowOrc.png',
				magic: 4,
				rewardGold: 25
			},
			{
				name: 'Poison Orc',
				element: 'Poison',
				attack: 3,
				defense: 2,
				ability: 'Poison',
				health: 20,
				imageUrl: '/MonsterImages/40-GreenOrc.png',
				magic: 7,
				rewardGold: 25
			},
			{
				name: 'Ice Orc',
				element: 'Ice',
				attack: 3,
				defense: 5,
				ability: 'Freeze',
				health: 21,
				imageUrl: '/MonsterImages/41-BlueOrc.png',
				magic: 7,
				rewardGold: 25
			},
			{
				name: 'Critical Spider',
				element: 'None',
				attack: 5,
				defense: 3,
				ability: 'Double-Strike',
				health: 15,
				imageUrl: '/MonsterImages/72-PurpleSpider.jpg',
				magic: 0,
				rewardGold: 22
			},
			{
				name: 'Fire Wasp',
				element: 'Fire',
				attack: 3,
				defense: 1,
				ability: 'Burn',
				health: 13,
				imageUrl: '/MonsterImages/97-RedWasp.jpg',
				magic: 4,
				rewardGold: 25
			},
			{
				name: 'Stun Wasp',
				element: 'Stun',
				attack: 3,
				defense: 1,
				ability: 'Stun',
				health: 12,
				imageUrl: '/MonsterImages/98-OrangeWasp.jpg',
				magic: 4,
				rewardGold: 25
			},
			{
				name: 'Lightning Wasp',
				element: 'Lightning',
				attack: 4,
				defense: 1,
				ability: 'Shock',
				health: 15,
				imageUrl: '/MonsterImages/99-YellowWasp.jpg',
				magic: 4,
				rewardGold: 25
			},
			{
				name: 'Poison Wasp',
				element: 'Poison',
				attack: 2,
				defense: 1,
				ability: 'Poison',
				health: 13,
				imageUrl: '/MonsterImages/100-GreenWasp.jpg',
				magic: 5,
				rewardGold: 25
			},
			{
				name: 'Ice Wasp',
				element: 'Ice',
				attack: 2,
				defense: 2,
				ability: 'Freeze',
				health: 13,
				imageUrl: '/MonsterImages/101-BlueWasp.jpg',
				magic: 5,
				rewardGold: 25
			}
		]
	},
	{
		tier: 5,
		monsters: [
			{
				name: 'Critical Wasp',
				element: 'None',
				attack: 5,
				defense: 3,
				ability: 'Double-Strike',
				health: 18,
				imageUrl: '/MonsterImages/102-PurpleWasp.jpg',
				magic: 0,
				rewardGold: 29
			},
			{
				name: 'Fire Drake',
				element: 'Fire',
				attack: 6,
				defense: 2,
				ability: 'Burn',
				health: 23,
				imageUrl: '/MonsterImages/31-RedDrake.png',
				magic: 5,
				rewardGold: 35
			},
			{
				name: 'Stun Drake',
				element: 'Stun',
				attack: 4,
				defense: 3,
				ability: 'Stun',
				health: 21,
				imageUrl: '/MonsterImages/32-OrangeDrake.png',
				magic: 5,
				rewardGold: 35
			},
			{
				name: 'Lightning Drake',
				element: 'Lightning',
				attack: 5,
				defense: 2,
				ability: 'Shock',
				health: 24,
				imageUrl: '/MonsterImages/33-YellowDrake.png',
				magic: 6,
				rewardGold: 35
			},
			{
				name: 'Poison Drake',
				element: 'Poison',
				attack: 3,
				defense: 3,
				ability: 'Poison',
				health: 23,
				imageUrl: '/MonsterImages/34-GreenDrake.png',
				magic: 7,
				rewardGold: 35
			},
			{
				name: 'Ice Drake',
				element: 'Ice',
				attack: 3,
				defense: 5,
				ability: 'Freeze',
				health: 23,
				imageUrl: '/MonsterImages/35-BlueDrake.png',
				magic: 6,
				rewardGold: 35
			},
			{
				name: 'Critical Orc',
				element: 'None',
				attack: 5,
				defense: 4,
				ability: 'Double-Strike',
				health: 27,
				imageUrl: '/MonsterImages/42-PurpleOrc.png',
				magic: 0,
				rewardGold: 32
			},
			{
				name: 'Fire Troll',
				element: 'Fire',
				attack: 7,
				defense: 4,
				ability: 'Burn',
				health: 27,
				imageUrl: '/MonsterImages/103-RedTroll.jpg',
				magic: 8,
				rewardGold: 35
			},
			{
				name: 'Stun Troll',
				element: 'Stun',
				attack: 6,
				defense: 5,
				ability: 'Stun',
				health: 26,
				imageUrl: '/MonsterImages/104-OrangeTroll.jpg',
				magic: 8,
				rewardGold: 35
			},
			{
				name: 'Lightning Troll',
				element: 'Lightning',
				attack: 6,
				defense: 4,
				ability: 'Shock',
				health: 29,
				imageUrl: '/MonsterImages/105-YellowTroll.jpg',
				magic: 8,
				rewardGold: 35
			},
			{
				name: 'Poison Troll',
				element: 'Poison',
				attack: 5,
				defense: 3,
				ability: 'Poison',
				health: 27,
				imageUrl: '/MonsterImages/106-GreenTroll.jpg',
				magic: 9,
				rewardGold: 35
			},
			{
				name: 'Ice Troll',
				element: 'Ice',
				attack: 5,
				defense: 6,
				ability: 'Freeze',
				health: 27,
				imageUrl: '/MonsterImages/107-BlueTroll.jpg',
				magic: 9,
				rewardGold: 35
			}
		]
	},
	{
		tier: 6,
		monsters: [
			{
				name: 'Critical Troll',
				element: 'None',
				attack: 8,
				defense: 7,
				ability: 'Double-Strike',
				health: 33,
				imageUrl: '/MonsterImages/108-PurpleTroll.jpg',
				magic: 0,
				rewardGold: 44
			},
			{
				name: 'Critical Drake',
				element: 'None',
				attack: 6,
				defense: 6,
				ability: 'Double-Strike',
				health: 29,
				imageUrl: '/MonsterImages/36-PurpleDrake.png',
				magic: 0,
				rewardGold: 44
			},
			{
				name: 'Fire Turtle',
				element: 'Fire',
				attack: 4,
				defense: 8,
				ability: 'Burn',
				health: 38,
				imageUrl: '/MonsterImages/43-RedTurtle.png',
				magic: 5,
				rewardGold: 50
			},
			{
				name: 'Stun Turtle',
				element: 'Stun',
				attack: 3,
				defense: 8,
				ability: 'Stun',
				health: 36,
				imageUrl: '/MonsterImages/44-OrangeTurtle.png',
				magic: 6,
				rewardGold: 50
			},
			{
				name: 'Lightning Turtle',
				element: 'Lightning',
				attack: 3,
				defense: 7,
				ability: 'Shock',
				health: 41,
				imageUrl: '/MonsterImages/45-YellowTurtle.png',
				magic: 6,
				rewardGold: 50
			},
			{
				name: 'Poison Turtle',
				element: 'Poison',
				attack: 2,
				defense: 6,
				ability: 'Poison',
				health: 39,
				imageUrl: '/MonsterImages/46-GreenTurtle.png',
				magic: 8,
				rewardGold: 50
			},
			{
				name: 'Ice Turtle',
				element: 'Ice',
				attack: 2,
				defense: 9,
				ability: 'Freeze',
				health: 39,
				imageUrl: '/MonsterImages/47-BlueTurtle.png',
				magic: 7,
				rewardGold: 50
			},
			{
				name: 'Fire Octopus',
				element: 'Fire',
				attack: 4,
				defense: 7,
				ability: 'Burn',
				health: 35,
				imageUrl: '/MonsterImages/115-RedOctopus.jpg',
				magic: 5,
				rewardGold: 50
			},
			{
				name: 'Stun Octopus',
				element: 'Stun',
				attack: 4,
				defense: 6,
				ability: 'Stun',
				health: 35,
				imageUrl: '/MonsterImages/116-OrangeOctopus.jpg',
				magic: 6,
				rewardGold: 50
			},
			{
				name: 'Lightning Octopus',
				element: 'Lightning',
				attack: 5,
				defense: 5,
				ability: 'Shock',
				health: 35,
				imageUrl: '/MonsterImages/117-YellowOctopus.jpg',
				magic: 6,
				rewardGold: 50
			},
			{
				name: 'Poison Octopus',
				element: 'Poison',
				attack: 4,
				defense: 5,
				ability: 'Poison',
				health: 35,
				imageUrl: '/MonsterImages/118-GreenOctopus.jpg',
				magic: 6,
				rewardGold: 50
			},
			{
				name: 'Ice Octopus',
				element: 'Ice',
				attack: 3,
				defense: 8,
				ability: 'Freeze',
				health: 35,
				imageUrl: '/MonsterImages/119-BlueOctopus.jpg',
				magic: 6,
				rewardGold: 50
			}
		]
	},
	{
		tier: 7,
		monsters: [
			{
				name: 'Critical Octopus',
				element: 'None',
				attack: 7,
				defense: 6,
				ability: 'Double-Strike',
				health: 48,
				imageUrl: '/MonsterImages/120-PurpleOctopus.jpg',
				magic: 0,
				rewardGold: 59
			},
			{
				name: 'Critical Turtle',
				element: 'None',
				attack: 5,
				defense: 10,
				ability: 'Double-Strike',
				health: 48,
				imageUrl: '/MonsterImages/48-PurpleTurtle.png',
				magic: 0,
				rewardGold: 59
			},
			{
				name: 'Fire Great Orc',
				element: 'Fire',
				attack: 7,
				defense: 7,
				ability: 'Burn',
				health: 53,
				imageUrl: '/MonsterImages/55-RedGreatOrc.png',
				magic: 10,
				rewardGold: 65
			},
			{
				name: 'Stun Great Orc',
				element: 'Stun',
				attack: 6,
				defense: 8,
				ability: 'Stun',
				health: 50,
				imageUrl: '/MonsterImages/56-OrangeGreatOrc.jpg',
				magic: 10,
				rewardGold: 65
			},
			{
				name: 'Lightning Great Orc',
				element: 'Lightning',
				attack: 6,
				defense: 7,
				ability: 'Shock',
				health: 57,
				imageUrl: '/MonsterImages/57-YellowGreatOrc.jpg',
				magic: 12,
				rewardGold: 65
			},
			{
				name: 'Poison Great Orc',
				element: 'Poison',
				attack: 5,
				defense: 6,
				ability: 'Poison',
				health: 53,
				imageUrl: '/MonsterImages/58-GreenGreatOrc.jpg',
				magic: 14,
				rewardGold: 65
			},
			{
				name: 'Ice Great Orc',
				element: 'Ice',
				attack: 4,
				defense: 8,
				ability: 'Freeze',
				health: 57,
				imageUrl: '/MonsterImages/59-BlueGreatOrc.jpg',
				magic: 15,
				rewardGold: 65
			},
			{
				name: 'Fire Raptor',
				element: 'Fire',
				attack: 7,
				defense: 5,
				ability: 'Burn',
				health: 50,
				imageUrl: '/MonsterImages/109-RedRaptor.png',
				magic: 10,
				rewardGold: 60
			},
			{
				name: 'Stun Raptor',
				element: 'Stun',
				attack: 6,
				defense: 6,
				ability: 'Stun',
				health: 50,
				imageUrl: '/MonsterImages/110-OrangeRaptor.png',
				magic: 10,
				rewardGold: 60
			},
			{
				name: 'Lightning Raptor',
				element: 'Lightning',
				attack: 6,
				defense: 5,
				ability: 'Shock',
				health: 50,
				imageUrl: '/MonsterImages/111-YellowRaptor.png',
				magic: 12,
				rewardGold: 60
			},
			{
				name: 'Poison Raptor',
				element: 'Poison',
				attack: 5,
				defense: 6,
				ability: 'Poison',
				health: 50,
				imageUrl: '/MonsterImages/112-GreenRaptor.jpg',
				magic: 14,
				rewardGold: 60
			},
			{
				name: 'Ice Raptor',
				element: 'Ice',
				attack: 4,
				defense: 7,
				ability: 'Freeze',
				health: 50,
				imageUrl: '/MonsterImages/113-BlueRaptor.jpg',
				magic: 15,
				rewardGold: 60
			}
		]
	},
	{
		tier: 8,
		monsters: [
			{
				name: 'Critical Raptor',
				element: 'None',
				attack: 8,
				defense: 7,
				ability: 'Double-Strike',
				health: 74,
				imageUrl: '/MonsterImages/114-PurpleRaptor.jpg',
				magic: 0,
				rewardGold: 79
			},
			{
				name: 'Critical Great Orc',
				element: 'None',
				attack: 8,
				defense: 9,
				ability: 'Double-Strike',
				health: 74,
				imageUrl: '/MonsterImages/60-PurpleGreatOrc.jpg',
				magic: 0,
				rewardGold: 79
			},
			{
				name: 'Fire Hell Hound',
				element: 'Fire',
				attack: 9,
				defense: 6,
				ability: 'Burn',
				health: 78,
				imageUrl: '/MonsterImages/79-RedHellHound.jpg',
				magic: 15,
				rewardGold: 82
			},
			{
				name: 'Stun Hell Hound',
				element: 'Stun',
				attack: 8,
				defense: 7,
				ability: 'Stun',
				health: 76,
				imageUrl: '/MonsterImages/80-OrangeHellHound.jpg',
				magic: 16,
				rewardGold: 82
			},
			{
				name: 'Lightning Hell Hound',
				element: 'Lightning',
				attack: 9,
				defense: 6,
				ability: 'Shock',
				health: 82,
				imageUrl: '/MonsterImages/81-YellowHellHound.jpg',
				magic: 17,
				rewardGold: 82
			},
			{
				name: 'Poison Hell Hound',
				element: 'Poison',
				attack: 7,
				defense: 6,
				ability: 'Poison',
				health: 78,
				imageUrl: '/MonsterImages/82-GreenHellHound.jpg',
				magic: 18,
				rewardGold: 82
			},
			{
				name: 'Ice Hell Hound',
				element: 'Ice',
				attack: 6,
				defense: 8,
				ability: 'Freeze',
				health: 78,
				imageUrl: '/MonsterImages/83-BlueHellHound.jpg',
				magic: 21,
				rewardGold: 82
			},
			{
				name: 'Fire Serpent',
				element: 'Fire',
				attack: 10,
				defense: 6,
				ability: 'Burn',
				health: 78,
				imageUrl: '/MonsterImages/85-RedSerpent.jpg',
				magic: 20,
				rewardGold: 82
			},
			{
				name: 'Stun Serpent',
				element: 'Stun',
				attack: 8,
				defense: 7,
				ability: 'Stun',
				health: 76,
				imageUrl: '/MonsterImages/86-OrangeSerpent.jpg',
				magic: 20,
				rewardGold: 82
			},
			{
				name: 'Lightning Serpent',
				element: 'Lightning',
				attack: 9,
				defense: 6,
				ability: 'Shock',
				health: 82,
				imageUrl: '/MonsterImages/87-YellowSerpent.jpg',
				magic: 22,
				rewardGold: 82
			},
			{
				name: 'Poison Serpent',
				element: 'Poison',
				attack: 7,
				defense: 6,
				ability: 'Poison',
				health: 78,
				imageUrl: '/MonsterImages/88-GreenSerpent.jpg',
				magic: 25,
				rewardGold: 82
			},
			{
				name: 'Ice Serpent',
				element: 'Ice',
				attack: 6,
				defense: 8,
				ability: 'Freeze',
				health: 78,
				imageUrl: '/MonsterImages/89-BlueSerpent.jpg',
				magic: 27,
				rewardGold: 82
			}
		]
	},
	{
		tier: 9,
		monsters: [
			{
				name: 'Critical Serpent',
				element: 'None',
				attack: 11,
				defense: 9,
				ability: 'Double-Strike',
				health: 98,
				imageUrl: '/MonsterImages/90-PurpleSerpent.jpg',
				magic: 0,
				rewardGold: 100
			},
			{
				name: 'Critical Hell Hound',
				element: 'None',
				attack: 10,
				defense: 9,
				ability: 'Double-Strike',
				health: 98,
				imageUrl: '/MonsterImages/84-PurpleHellHound.jpg',
				magic: 0,
				rewardGold: 100
			},
			{
				name: 'Fire Beholder',
				element: 'Fire',
				attack: 9,
				defense: 6,
				ability: 'Burn',
				health: 108,
				imageUrl: '/MonsterImages/49-RedBeholder.png',
				magic: 22,
				rewardGold: 113
			},
			{
				name: 'Stun Beholder',
				element: 'Stun',
				attack: 7,
				defense: 7,
				ability: 'Stun',
				health: 103,
				imageUrl: '/MonsterImages/50-OrangeBeholder.png',
				magic: 25,
				rewardGold: 113
			},
			{
				name: 'Lightning Beholder',
				element: 'Lightning',
				attack: 8,
				defense: 6,
				ability: 'Shock',
				health: 113,
				imageUrl: '/MonsterImages/51-YellowBeholder.png',
				magic: 25,
				rewardGold: 113
			},
			{
				name: 'Poison Beholder',
				element: 'Poison',
				attack: 6,
				defense: 6,
				ability: 'Poison',
				health: 108,
				imageUrl: '/MonsterImages/52-GreenBeholder.png',
				magic: 30,
				rewardGold: 113
			},
			{
				name: 'Ice Beholder',
				element: 'Ice',
				attack: 6,
				defense: 8,
				ability: 'Freeze',
				health: 110,
				imageUrl: '/MonsterImages/53-BlueBeholder.png',
				magic: 32,
				rewardGold: 113
			},
			{
				name: 'Critical Beholder',
				element: 'None',
				attack: 10,
				defense: 9,
				ability: 'Double-Strike',
				health: 116,
				imageUrl: '/MonsterImages/54-PurpleBeholder.png',
				magic: 0,
				rewardGold: 105
			},
			{
				name: 'Fire Dragon',
				element: 'Fire',
				attack: 11,
				defense: 8,
				ability: 'Burn',
				health: 113,
				imageUrl: '/MonsterImages/61-RedDragon.png',
				magic: 25,
				rewardGold: 113
			},
			{
				name: 'Stun Dragon',
				element: 'Stun',
				attack: 9,
				defense: 9,
				ability: 'Stun',
				health: 105,
				imageUrl: '/MonsterImages/62-OrangeDragon.png',
				magic: 26,
				rewardGold: 113
			},
			{
				name: 'Lightning Dragon',
				element: 'Lightning',
				attack: 9,
				defense: 8,
				ability: 'Shock',
				health: 112,
				imageUrl: '/MonsterImages/63-YellowDragon.png',
				magic: 30,
				rewardGold: 113
			},
			{
				name: 'Poison Dragon',
				element: 'Poison',
				attack: 8,
				defense: 7,
				ability: 'Poison',
				health: 108,
				imageUrl: '/MonsterImages/64-GreenDragon.png',
				magic: 32,
				rewardGold: 113
			},
			{
				name: 'Ice Dragon',
				element: 'Ice',
				attack: 7,
				defense: 9,
				ability: 'Freeze',
				health: 105,
				imageUrl: '/MonsterImages/65-BlueDragon.png',
				magic: 30,
				rewardGold: 113
			},
			{
				name: 'Critical Dragon',
				element: 'None',
				attack: 11,
				defense: 12,
				ability: 'Double-Strike',
				health: 123,
				imageUrl: '/MonsterImages/66-PurpleDragon.jpg',
				magic: 0,
				rewardGold: 105
			}
		]
	},
	{
		tier: 10,
		monsters: [
			{
				name: 'Rainbow Unicorn',
				element: 'Rainbow',
				attack: 52,
				defense: 12,
				ability: 'Blast',
				health: 130,
				imageUrl: '/MonsterImages/200-BossRBUnicorn.jpg',
				magic: 115,
				rewardGold: 0
			},
			{
				name: 'Black and White Unicorn',
				element: 'None',
				attack: 41,
				defense: 20,
				ability: 'Speed',
				health: 115,
				imageUrl: '/MonsterImages/201-BossBWUnicorn.jpg',
				magic: 68,
				rewardGold: 0
			},
			{
				name: 'Black and White Kraken',
				element: 'None',
				attack: 27,
				defense: 20,
				ability: 'Absorb',
				health: 207,
				imageUrl: '/MonsterImages/202-BossBWKraken.jpg',
				magic: 24,
				rewardGold: 0
			},
			{
				name: 'Rainbow Kraken',
				element: 'Rainbow',
				attack: 28,
				defense: 17,
				ability: 'Blast',
				health: 160,
				imageUrl: '/MonsterImages/203-BossRBKraken.jpg',
				magic: 65,
				rewardGold: 0
			},
			{
				name: 'Rainbow Cerberus',
				element: 'Rainbow',
				attack: 55,
				defense: 15,
				ability: 'Blast',
				health: 115,
				imageUrl: '/MonsterImages/204-BossRBCerberus.jpg',
				magic: 55,
				rewardGold: 0
			},
			{
				name: 'Black and White Cerberus',
				element: 'None',
				attack: 55,
				defense: 20,
				ability: 'Rest',
				health: 65,
				imageUrl: '/MonsterImages/205-BossBWCerberus.jpg',
				magic: 110,
				rewardGold: 0
			},
			{
				name: 'Black and White Gorilla',
				element: 'None',
				attack: 60,
				defense: 20,
				ability: 'Smash',
				health: 95,
				imageUrl: '/MonsterImages/206-BossBWGorilla.jpg',
				magic: 27,
				rewardGold: 0
			},
			{
				name: 'Rainbow Gorilla',
				element: 'Rainbow',
				attack: 60,
				defense: 15,
				ability: 'Blast',
				health: 115,
				imageUrl: '/MonsterImages/207-BossRBGorilla.jpg',
				magic: 90,
				rewardGold: 0
			},
			{
				name: 'Rainbow Rex',
				element: 'Rainbow',
				attack: 53,
				defense: 15,
				ability: 'Blast',
				health: 115,
				imageUrl: '/MonsterImages/208-BossRBRex.jpg',
				magic: 75,
				rewardGold: 0
			},
			{
				name: 'Black and White Rex',
				element: 'None',
				attack: 53,
				defense: 20,
				ability: 'Slice',
				health: 85,
				imageUrl: '/MonsterImages/209-BossBWRex.jpg',
				magic: 75,
				rewardGold: 0
			},
			{
				name: 'World Eater',
				element: 'None',
				attack: 40,
				defense: 15,
				ability: 'Devour',
				health: 160,
				imageUrl: '/MonsterImages/300-BossWorldEater.jpg',
				magic: 100,
				rewardGold: 0
			},
			{
				name: 'Eater Of Worlds',
				element: 'None',
				attack: 40,
				defense: 20,
				ability: 'Devour',
				health: 165,
				imageUrl: '/MonsterImages/301-BossEaterOfWorlds.jpg',
				magic: 80,
				rewardGold: 0
			}
		]
	}
];
