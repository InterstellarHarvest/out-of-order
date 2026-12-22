-- Source for Storyboard.app (build: osacompile -s -o Storyboard.app Storyboard.applescript).
-- Double-click: starts the local storyboard server in the background (no Terminal) and opens the viewer.
-- The app stays open in the Dock while the server runs; quitting it stops the server.
property pidFile : "/tmp/out-of-order-storyboard.pid"

on run
	set here to POSIX path of (do shell script "dirname " & quoted form of POSIX path of (path to me))
	set cmd to "cd " & quoted form of here & " && [ -s \"$HOME/.nvm/nvm.sh\" ] && . \"$HOME/.nvm/nvm.sh\" >/dev/null 2>&1; nohup node serve.js --update --open >/tmp/out-of-order-storyboard.log 2>&1 & echo $! > " & pidFile
	do shell script "/bin/zsh -l -c " & quoted form of cmd
end run

on idle
	return 60
end idle

on quit
	try
		do shell script "[ -f " & pidFile & " ] && kill $(cat " & pidFile & ") 2>/dev/null; rm -f " & pidFile
	end try
	continue quit
end quit
