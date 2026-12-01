$variants = @(
	@{ name = 'bonus 4,8'; set = '4,8'; noAtk = $null },
	@{ name = 'bonus 2,5,8'; set = '2,5,8'; noAtk = $null },
	@{ name = 'bonus 3,6,9'; set = '3,6,9'; noAtk = $null },
	@{ name = 'bonus 2,4,6'; set = '2,4,6'; noAtk = $null },
	@{ name = 'bonus 2,4,6,8 no attack'; set = '2,4,6,8'; noAtk = '1' },
	@{ name = 'bonus 4,6,8'; set = '4,6,8'; noAtk = $null }
)
foreach ($v in $variants) {
	$env:TIER_BONUS_SET = $v.set
	if ($v.noAtk) { $env:TIER_BONUS_NO_ATTACK = '1' } else { Remove-Item Env:TIER_BONUS_NO_ATTACK -ErrorAction SilentlyContinue }
	node .tmp-full-sim.mjs > .tmp-variant.json
	Write-Output "##### $($v.name)"
	node -e "const r=require('./.tmp-variant.json');for(const[k,v]of Object.entries(r)){console.log(k,'reach',v.bossReached,'| none',v.bossWinsByBlessing.none.split(',')[0],'| revive',v.bossWinsByBlessing.revivePotion.split(',')[0]);console.log('  deaths',v.deathsByTier.slice(5).join(' '))}"
}
Remove-Item Env:TIER_BONUS_SET, Env:TIER_BONUS_NO_ATTACK -ErrorAction SilentlyContinue
