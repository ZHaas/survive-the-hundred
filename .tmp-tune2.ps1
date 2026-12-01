param([string[]]$Pressures)
foreach ($p in $Pressures) {
	$env:PRESSURE = $p
	$env:SAVE_SNAPSHOTS = '1'
	node .tmp-balance-sim.mjs > .tmp-tune.json
	Write-Output "##### $p"
	node -e "const r=require('./.tmp-tune.json');for(const[k,v]of Object.entries(r)){console.log(k,v.bossReached,'|',v.deathsByTier);console.log('  onehit',v.oneHitPctByTier);console.log('  killers',v.topKillers)}"
}
Remove-Item Env:PRESSURE, Env:SAVE_SNAPSHOTS -ErrorAction SilentlyContinue
