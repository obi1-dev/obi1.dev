const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

for (const details of document.querySelectorAll<HTMLDetailsElement>(
	".disclosure",
)) {
	const summary = details.querySelector("summary");
	const content = details.querySelector<HTMLElement>(".disclosure-content");
	if (!summary || !content) continue;
	let animation: Animation | undefined;
	let expanded = details.open;
	summary.setAttribute("aria-expanded", String(expanded));

	function setExpanded(next: boolean) {
		if (!content || !summary) return;
		expanded = next;
		const height = content.getBoundingClientRect().height;
		animation?.cancel();
		summary.setAttribute("aria-expanded", String(next));
		if (reducedMotion.matches) {
			details.open = next;
			return;
		}
		details.open = true;
		animation = content.animate(
			[
				{ height: `${height}px`, opacity: next ? 0 : 1 },
				{
					height: `${next ? content.scrollHeight : 0}px`,
					opacity: next ? 1 : 0,
				},
			],
			{ duration: 200, easing: "ease-out" },
		);
		animation.onfinish = () => {
			details.open = next;
			animation = undefined;
		};
	}

	summary.addEventListener("click", (event) => {
		event.preventDefault();
		setExpanded(!expanded);
	});
	details.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && expanded) {
			setExpanded(false);
			summary.focus();
		}
	});
	content.addEventListener("click", (event) => {
		if (!(event.target instanceof Element)) return;
		const link = event.target.closest<HTMLAnchorElement>("a");
		if (!link) return;
		setExpanded(false);
		// Move focus out of a closing disclosure to the same-page destination.
		const destination = new URL(link.href);
		if (destination.pathname === window.location.pathname && destination.hash) {
			const target = document.getElementById(
				decodeURIComponent(destination.hash.slice(1)),
			);
			if (target) {
				target.setAttribute("tabindex", "-1");
				target.focus({ preventScroll: true });
			}
		} else {
			summary.focus();
		}
	});
	reducedMotion.addEventListener("change", () => {
		animation?.cancel();
		animation = undefined;
		details.open = expanded;
	});
}
