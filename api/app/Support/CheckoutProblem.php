<?php

namespace App\Support;

use RuntimeException;

/** Something the shopper can put right, such as an item selling out. */
class CheckoutProblem extends RuntimeException {}
