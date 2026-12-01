param([string[]]$Pressures)
foreach ($p in $Pressures) {
	$env:PRESSURE = $p
	node .tmp-balance-sim.mjs > .tmp-tune.json
	Write-Output "##### $p"
	node -e "const r=require('./.tmp-tune.json');for(const[k,v]of Object.entries(r)){console.log(k,v.bossReached,'|',v.deathsByTier);console.log('  boss none',v.bossWinPctAllBossesForced.none,'revive',v.bossWinPctAllBossesForced.revivePotion,'| killers',v.topKillers)}"
}
Remove-Item Env:PRESSURE -ErrorAction SilentlyContinue
