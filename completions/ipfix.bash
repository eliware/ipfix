_ipfix_completions() {
  local commands="init config health ready summary views flows quality alerts inventory enrich export metrics performance benchmarks events api"
  local options="--help -h --version -v --json -j --jq -q --template -t --source --destination --exporter --vm --sourceVm --destinationVm --mac --protocol --port --asn --hours --limit --format --includeTest --id --ip"
  local values=""
  case "${COMP_WORDS[1]}" in
    config) values="show path unset" ;;
    flows) values="get" ;;
  esac
  case "${COMP_WORDS[COMP_CWORD-1]}" in
    --format) values="csv json" ;;
  esac
  COMPREPLY=( $(compgen -W "$commands $options $values" -- "${COMP_WORDS[COMP_CWORD]}") )
}
complete -F _ipfix_completions ipfix
