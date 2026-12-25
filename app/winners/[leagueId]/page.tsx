"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useParams } from "next/navigation";
import styles from "./winners.module.css"
import confetti from "canvas-confetti"

type MatrixPlayer = {
  user_id: string
  nickname: string
  round_number: number
  is_win: boolean
  is_league_winner: boolean
  has_choice: boolean
  elim_round: number | null
  round_status: string | null
}

type LeagueDashboard = {
  league_id: string
  league_name: string
  total_players: number
  rounds_count: number
  league_status: string
}

type Winner = {
  user_id: string
  nickname: string
}


export default function WinnersPage() {
	const { leagueId } = useParams<{ leagueId: string }>();
	const [leagueName, setLeagueName] = useState("")
	const [loading, setLoading] = useState(true)
	const [winners, setWinners] = useState<
		{ user_id: string; nickname: string }[]
	>([]);
	const [initialPlayers, setInitialPlayers] = useState(0)
	const [totalRounds, setTotalRounds] = useState(0)
	const [winnersNumber, setWinnersNumber] = useState(0)
	const [eliminatedPlayers, setEliminatedPlayers] = useState(0)

	useEffect(() => {
		load()
	}, [leagueId])

	useEffect(() => {
	if (loading || winners.length === 0) return

	confetti({
		particleCount: 150,
		spread: 90,
		origin: { y: 0.6 },
		colors: ["#d6ad50", "#ffffff", "#f4d477"]
	})
	}, [loading, winners.length])	

	async function load() {
	setLoading(true)

	// load Matrix
	const { data: matrix, error: matrixError } = await supabase.rpc(
		"get_league_matrix_v2",
		{ p_league_id: leagueId }
	)

	if (matrixError) {
		alert(matrixError.message)
		setLoading(false)
		return
	}

	const players = (matrix ?? []) as MatrixPlayer[]

	// Check session
	const {
		data: { session }
	} = await supabase.auth.getSession()

	if (!session?.user) {
		location.href = "/"
		return
	}

	// Load leagues
	const {
		data: leaguesData,
		error: leaguesError
	} = await supabase
		.rpc("get_my_leagues_dashboard_v2")

	if (leaguesError) {
		console.error("Error loading leagues:", leaguesError)
		alert(leaguesError.message)
		setLoading(false)
		return
	}

	const leagues = (leaguesData ?? []) as LeagueDashboard[]

	// Filter leagues
	const league = leagues.find(
	item => item.league_id === leagueId
	)

	if (league) {
	setLeagueName(league.league_name || "");
	setInitialPlayers(league.total_players);
	setTotalRounds(league.rounds_count);

	console.log("League status:", league.league_status);
	console.log("League rounds:", league.rounds_count);
	console.log("League players:", league.total_players);
	} else {
	console.error("League not found:", leagueId);
	setLoading(false);
	return;
	}

	// process players
	const maxRound = players.length
	? Math.max(...players.map(player => player.round_number))
	: 0

	const lastRound = players.filter(
	player => player.round_number === maxRound
	)

	console.log("lastRound= ",lastRound);
	console.log("Last round:", maxRound);
	console.table(
	lastRound.map(player => ({
		nickname: player.nickname,
		is_win: player.is_win,
		is_league_winner: player.is_league_winner,
		has_choice: player.has_choice,
		elim_round: player.elim_round,
		round_status: player.round_status
	}))
	);
	
	const uniqueWinners: Winner[] = Array.from(
	new Map<string, Winner>(
		lastRound
		.filter(player => player.is_league_winner)
		.map(player => [
			player.user_id,
			{
			user_id: player.user_id,
			nickname: player.nickname
			}
		])
	).values()
	)
	
	setWinners(uniqueWinners);
	setWinnersNumber(uniqueWinners.length);
	setEliminatedPlayers(league.total_players-uniqueWinners.length);
	
	console.log("Winners:", uniqueWinners);
	setLoading(false)
	}

	return (
	<div className={styles.page}>
		<header className={styles.header}>
		<h1 className={styles.title}>🏆 Winners</h1>
		<h2 className={styles.leagueName}>{leagueName}</h2>
		<p className={styles.subtitle}>Ultimo Uomo Challenge</p>
		</header>

		<div className={styles.trophy}>🏆</div>

		<section className={styles.winnersSection}>
		{winners.length > 0 && (
			<h2 className={styles.winnersTitle}>
			{winners.length === 1 ? "IL VINCITORE" : "I VINCITORI"}
			</h2>
		)}

		<div className={styles.winnersList}>
			{winners.map(winner => (
			<div key={winner.user_id} className={styles.winner}>
				<span className={styles.winnerIcon}>🥇</span>
				<strong>{winner.nickname}</strong>
			</div>
			))}
		</div>
		</section>

		<div className={styles.congratulations}>
		Complimenti! {winners.length === 1 ? "Hai" : "Avete"} conquistato la lega.
		</div>

		<section className={styles.statsGrid}>
		<div className={styles.statCard}>
			<span className={styles.statValue}>{initialPlayers}</span>
			<span className={styles.statLabel}>Giocatori iniziali</span>
		</div>

		<div className={styles.statCard}>
			<span className={styles.statValue}>{totalRounds}</span>
			<span className={styles.statLabel}>Rounds giocati</span>
		</div>

		<div className={styles.statCard}>
			<span className={styles.statValue}>{winnersNumber}</span>
			<span className={styles.statLabel}>Vincitori</span>
		</div>

		<div className={styles.statCard}>
			<span className={styles.statValue}>{eliminatedPlayers}</span>
			<span className={styles.statLabel}>Giocatori eliminati</span>
		</div>
		</section>
	</div>
	)
	;
}